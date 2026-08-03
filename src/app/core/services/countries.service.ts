import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Country, CreateCountryRequest, UpdateCountryRequest } from '../models';

/** Talks to `/countries` — admin-managed catalogue used by HC/BK executions. */
@Injectable({ providedIn: 'root' })
export class CountriesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/countries`;

  list(): Observable<Country[]> {
    return this.http.get<Country[]>(this.baseUrl);
  }

  create(request: CreateCountryRequest): Observable<Country> {
    return this.http.post<Country>(this.baseUrl, request);
  }

  update(code: string, request: UpdateCountryRequest): Observable<Country> {
    return this.http.put<Country>(`${this.baseUrl}/${code}`, request);
  }

  delete(code: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${code}`);
  }
}
