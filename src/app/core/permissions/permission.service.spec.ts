import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { PermissionService } from './permission.service';
import { environment } from '../../../environments/environment';

// Regression coverage for the bug found during review: this service used to
// call a nonexistent `/permissions/effective` endpoint, so permissions never
// loaded for anyone (including ADMIN) and every permission-gated screen was
// silently unreachable. It now calls the real `GET /auth/me`.

describe('PermissionService', () => {
  let service: PermissionService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PermissionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('loads permission keys from GET /auth/me, not a dedicated /permissions endpoint', () => {
    service.loadEffectivePermissions().subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/me`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: 'user-1', role: 'ADMIN', permissions: ['user.create', 'role.manage'] });

    expect(service.hasPermission('user.create')).toBe(true);
    expect(service.hasPermission('role.manage')).toBe(true);
    expect(service.hasPermission('nonexistent.key')).toBe(false);
  });

  describe('ensureLoaded()', () => {
    it('fetches permissions the first time it is called', () => {
      let resolved = false;
      service.ensureLoaded().subscribe(() => (resolved = true));

      const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/me`);
      req.flush({ permissions: ['team.view'] });

      expect(resolved).toBe(true);
      expect(service.hasPermission('team.view')).toBe(true);
    });

    it('does not re-fetch once already loaded this session', () => {
      service.ensureLoaded().subscribe();
      httpMock.expectOne(`${environment.apiBaseUrl}/auth/me`).flush({ permissions: [] });

      service.ensureLoaded().subscribe();
      httpMock.expectNone(`${environment.apiBaseUrl}/auth/me`);
    });

    it('fails closed (resolves true, but with empty permissions) when the request errors', () => {
      let resolved = false;
      service.ensureLoaded().subscribe((ok) => (resolved = ok));

      httpMock.expectOne(`${environment.apiBaseUrl}/auth/me`).flush(
        { message: 'boom' },
        { status: 500, statusText: 'Server Error' },
      );

      // Navigation isn't blocked forever, but nothing is granted either —
      // every hasPermission() check downstream correctly denies.
      expect(resolved).toBe(true);
      expect(service.hasPermission('user.create')).toBe(false);
    });
  });

  describe('clear()', () => {
    it('resets permissions and forces the next ensureLoaded() to re-fetch', () => {
      service.ensureLoaded().subscribe();
      httpMock.expectOne(`${environment.apiBaseUrl}/auth/me`).flush({ permissions: ['user.create'] });
      expect(service.hasPermission('user.create')).toBe(true);

      service.clear();
      expect(service.hasPermission('user.create')).toBe(false);

      service.ensureLoaded().subscribe();
      httpMock.expectOne(`${environment.apiBaseUrl}/auth/me`).flush({ permissions: [] });
    });
  });
});
