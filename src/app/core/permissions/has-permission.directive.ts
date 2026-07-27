import {
  Directive,
  EffectRef,
  Input,
  OnDestroy,
  TemplateRef,
  ViewContainerRef,
  effect,
  inject,
} from '@angular/core';
import { PermissionService } from './permission.service';

/**
 * Structural directive that only renders its host template when the
 * current user holds the given permission key, e.g.
 * `<button *appHasPermission="'user.create'">...</button>` (contract §7).
 */
@Directive({
  selector: '[appHasPermission]',
  standalone: true,
})
export class HasPermissionDirective implements OnDestroy {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly permissionService = inject(PermissionService);

  private permissionKey: string | null = null;
  private hasView = false;
  private readonly effectRef: EffectRef;

  constructor() {
    this.effectRef = effect(() => {
      // Read the signal so this effect re-runs whenever permissions change.
      this.permissionService.permissions();
      this.updateView();
    });
  }

  @Input()
  set appHasPermission(key: string) {
    this.permissionKey = key;
    this.updateView();
  }

  private updateView(): void {
    const granted = this.permissionKey ? this.permissionService.hasPermission(this.permissionKey) : false;

    if (granted && !this.hasView) {
      this.viewContainer.createEmbeddedView(this.templateRef);
      this.hasView = true;
    } else if (!granted && this.hasView) {
      this.viewContainer.clear();
      this.hasView = false;
    }
  }

  ngOnDestroy(): void {
    this.effectRef.destroy();
  }
}
