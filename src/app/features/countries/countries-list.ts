import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Country } from '../../core/models';
import { CountriesService } from '../../core/services/countries.service';
import { HasPermissionDirective } from '../../core/permissions/has-permission.directive';

@Component({
  selector: 'app-countries-list',
  standalone: true,
  imports: [RouterLink, MatTableModule, MatButtonModule, MatIconModule, HasPermissionDirective],
  templateUrl: './countries-list.html',
  styleUrl: './countries-list.scss',
})
export class CountriesList implements OnInit {
  private readonly countriesService = inject(CountriesService);
  private readonly snackBar = inject(MatSnackBar);

  readonly countries = signal<Country[]>([]);
  readonly loading = signal(true);
  readonly displayedColumns = ['code', 'name', 'actions'];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.countriesService.list().subscribe({
      next: (countries) => {
        this.countries.set(countries);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.snackBar.open('Could not load countries.', 'Dismiss', { duration: 4000 });
      },
    });
  }

  delete(country: Country): void {
    if (!confirm(`Delete country "${country.name}" (${country.code})?`)) {
      return;
    }
    this.countriesService.delete(country.code).subscribe({
      next: () => {
        this.snackBar.open('Country deleted.', 'Dismiss', { duration: 3000 });
        this.load();
      },
      error: (error) =>
        this.snackBar.open(
          error.error?.message ?? 'Could not delete country.',
          'Dismiss',
          { duration: 5000 },
        ),
    });
  }
}
