import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { UpdateWorkGroupDescriptionUseCase } from '../../../application/use-cases/update-work-group-description.use-case';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { QueryState } from '../../../application/state/query-state';
import { PageActions } from '../../state/page-actions';
import { QueryFeedbackComponent } from '../../components/query-feedback/query-feedback.component';
import { ActionFeedbackComponent } from '../../components/action-feedback/action-feedback.component';
import { ConfigurationLabelPipe } from '../../state/labels';

import { WorkGroupDetail } from '../../../domain/models/details';
import { GetWorkGroupUseCase } from '../../../application/use-cases/get-work-group.use-case';
import { DeactivateWorkGroupUseCase } from '../../../application/use-cases/deactivate-work-group.use-case';
@Component({
  selector: 'hg-work-group-detail-page',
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
  templateUrl: './work-group-detail.page.html',
  styleUrl: '../../configuration-page.css',
})
export class WorkGroupDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly actions = inject(PageActions);
  private readonly get = inject(GetWorkGroupUseCase);
  private readonly deactivate = inject(DeactivateWorkGroupUseCase);
  readonly state = new QueryState<WorkGroupDetail>();
  private readonly updateWorkGroupDescription = inject(UpdateWorkGroupDescriptionUseCase);
  readonly editingDescription = signal(false);
  readonly descriptionForm = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    purpose: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(500)]],
    classification: ['', [Validators.maxLength(100)]],
  });
  get id() {
    return this.route.snapshot.paramMap.get('groupId') ?? '';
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
    const resource = this.state.data()?.group;
    if (!resource) return;
    this.descriptionForm.reset({ name: resource.name, purpose: resource.purpose, classification: resource.classification ?? '' });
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
    const { name, purpose, classification } = this.descriptionForm.getRawValue();
    const saved = await this.actions.run(
      'Guardar datos del grupo',
      () => this.updateWorkGroupDescription.execute(id, name, purpose, classification),
      () => this.load(),
      undefined,
      this.descriptionForm,
    );
    if (saved && this.id === id) this.editingDescription.set(false);
  }
  disable() {
    const id = this.id;
    return this.actions.run(
      'Desactivar grupo',
      () => this.deactivate.execute(id),
      () => this.load(),
      'El grupo se conservará en el historial. Solo puede desactivarse cuando no tenga reservorios ni perfiles activos.',
    );
  }
}
