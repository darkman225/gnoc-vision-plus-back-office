import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

// Regression coverage for the concurrency bug found during review: when
// multiple requests 401 around the same time, only one refresh() call
// should fire (the backend rotates refresh tokens on use, so a second
// concurrent refresh would be rejected as "already used" and force a
// spurious logout). And critically: if that single in-flight refresh FAILS,
// every request that was waiting on it must also fail — not hang forever,
// which is what happened before this was fixed (a BehaviorSubject reset to
// `null` before each attempt made "not resolved yet" and "failed" the same
// value, so a `filter(token !== null)` waiter could never be released by a
// genuine failure).

interface MockAuthService {
  getAccessToken: ReturnType<typeof vi.fn>;
  refresh: ReturnType<typeof vi.fn>;
  clearSession: ReturnType<typeof vi.fn>;
}

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: MockAuthService;
  let router: { navigate: ReturnType<typeof vi.fn>; url: string };

  beforeEach(() => {
    authService = {
      getAccessToken: vi.fn().mockReturnValue('initial-access-token'),
      refresh: vi.fn(),
      clearSession: vi.fn(),
    };
    router = { navigate: vi.fn(), url: '/users' };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('attaches the bearer token and withCredentials on every request', () => {
    http.get('/api/v1/teams').subscribe();

    const req = httpMock.expectOne('/api/v1/teams');
    expect(req.request.headers.get('Authorization')).toBe('Bearer initial-access-token');
    expect(req.request.withCredentials).toBe(true);
    req.flush({});
  });

  it('does not attach a bearer token on the auth-free login/refresh paths', () => {
    http.post('/api/v1/auth/login', {}).subscribe();

    const req = httpMock.expectOne('/api/v1/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(req.request.withCredentials).toBe(true);
    req.flush({});
  });

  it('on a single 401, refreshes once and retries the original request with the new token', () => {
    const refreshSubject = new Subject<{ accessToken: string }>();
    authService.refresh.mockReturnValue(refreshSubject.asObservable());

    let result: unknown;
    http.get('/api/v1/teams').subscribe((res) => (result = res));

    const first = httpMock.expectOne('/api/v1/teams');
    first.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(authService.refresh).toHaveBeenCalledTimes(1);

    refreshSubject.next({ accessToken: 'refreshed-token' });
    refreshSubject.complete();

    const retried = httpMock.expectOne('/api/v1/teams');
    expect(retried.request.headers.get('Authorization')).toBe('Bearer refreshed-token');
    retried.flush({ ok: true });

    expect(result).toEqual({ ok: true });
  });

  it('deduplicates concurrent refreshes: two requests 401ing together trigger only one refresh() call', () => {
    const refreshSubject = new Subject<{ accessToken: string }>();
    authService.refresh.mockReturnValue(refreshSubject.asObservable());

    let resultA: unknown;
    let resultB: unknown;
    http.get('/api/v1/teams').subscribe((res) => (resultA = res));
    http.get('/api/v1/executions').subscribe((res) => (resultB = res));

    httpMock
      .expectOne('/api/v1/teams')
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    httpMock
      .expectOne('/api/v1/executions')
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    // Only the FIRST 401 should have started a refresh; the second request
    // must be waiting on refreshComplete$, not calling refresh() again.
    expect(authService.refresh).toHaveBeenCalledTimes(1);

    refreshSubject.next({ accessToken: 'refreshed-token' });
    refreshSubject.complete();

    httpMock.expectOne('/api/v1/teams').flush({ from: 'teams' });
    httpMock.expectOne('/api/v1/executions').flush({ from: 'executions' });

    expect(resultA).toEqual({ from: 'teams' });
    expect(resultB).toEqual({ from: 'executions' });
  });

  it('fails every waiting request (does not hang) and logs out once when the shared refresh itself fails', () => {
    const refreshSubject = new Subject<{ accessToken: string }>();
    authService.refresh.mockReturnValue(refreshSubject.asObservable());

    let errorA: unknown;
    let errorB: unknown;
    http.get('/api/v1/teams').subscribe({ error: (e) => (errorA = e) });
    http.get('/api/v1/executions').subscribe({ error: (e) => (errorB = e) });

    httpMock
      .expectOne('/api/v1/teams')
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    httpMock
      .expectOne('/api/v1/executions')
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    refreshSubject.error(new Error('refresh token expired'));

    // Both the initiating request AND the request that was only waiting on
    // refreshComplete$ must surface an error — neither should hang.
    expect(errorA).toBeTruthy();
    expect(errorB).toBeTruthy();
    expect(authService.clearSession).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { sessionExpired: '1', returnUrl: '/users' },
    });
  });
});
