import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { UpdateReservoirDescriptionUseCase } from '../../../application/use-cases/update-reservoir-description.use-case';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { QueryState } from '../../../application/state/query-state';
import { PageActions } from '../../state/page-actions';
import { QueryFeedbackComponent } from '../../components/query-feedback/query-feedback.component';
import { ActionFeedbackComponent } from '../../components/action-feedback/action-feedback.component';
import { ConfigurationLabelPipe } from '../../state/labels';

import { ReservoirDetail } from '../../../domain/models/details';
import { GetReservoirUseCase } from '../../../application/use-cases/get-reservoir.use-case';
import { DeactivateReservoirUseCase } from '../../../application/use-cases/deactivate-reservoir.use-case';
@Component({
  selector: 'hg-reservoir-detail-page',
  standalone: true,
  imports: [
    RouterLink,
    MatButtonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    QueryFeedbackComponent,
    ActionFeedbackComponent,
    ConfigurationLabelPipe,
  ],
  providers: [PageActions],
  templateUrl: './reservoir-detail.page.html',
  styleUrl: '../../configuration-page.css',
})
export class ReservoirDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly actions = inject(PageActions);
  private readonly get = inject(GetReservoirUseCase);
  private readonly deactivate = inject(DeactivateReservoirUseCase);
  readonly state = new QueryState<ReservoirDetail>();
  private readonly updateReservoirDescription = inject(UpdateReservoirDescriptionUseCase);
  readonly editingDescription = signal(false);
  readonly descriptionForm = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    location: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(250)]],
  });
  get id() {
    return this.route.snapshot.paramMap.get('reservoirId') ?? '';
  }
  ngOnInit() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.editingDescription.set(false);
      this.state.data.set(null);
      void this.load();
    });
  }
  load() {
    const id = this.id;
    return this.state.load((signal) => this.get.execute(id, signal));
  }
  editDescription() {
    const resource = this.state.data()?.reservoir;
    if (!resource) return;
    this.descriptionForm.reset({ name: resource.name, location: resource.location });
    this.editingDescription.set(true);
  }
  async saveDescription() {
    if (this.actions.submitting() || !this.editingDescription()) return;
    for (const control of Object.values(this.descriptionForm.controls)) {
      control.setValue(control.value.trim());
    }
    if (this.descriptionForm.invalid) {
      this.descriptionForm.markAllAsTouched();
      return;
    }
    const id = this.id;
    const { name, location } = this.descriptionForm.getRawValue();
    const saved = await this.actions.run(
      'Guardar datos del reservorio',
      () => this.updateReservoirDescription.execute(id, name, location),
      () => this.load(),
      undefined,
      this.descriptionForm,
    );
    if (saved && this.id === id) this.editingDescription.set(false);
  }
  disable() {
    const id = this.id;
    return this.actions.run(
      'Desactivar reservorio',
      () => this.deactivate.execute(id),
      () => this.load(),
      'Se conservará su historial. Primero deben cerrarse sus asignaciones y retirarse la vinculación con el dispositivo.',
    );
  }
}
