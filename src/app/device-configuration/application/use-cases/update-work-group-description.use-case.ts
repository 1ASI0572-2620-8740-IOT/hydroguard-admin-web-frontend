import { inject, Injectable } from '@angular/core';
import { WorkGroupRepository } from '../../domain/ports/work-group.repository';

@Injectable({ providedIn: 'root' })
export class UpdateWorkGroupDescriptionUseCase {
  private readonly repository = inject(WorkGroupRepository);

  execute(id: string, name: string, purpose: string, classification: string) {
    return this.repository.updateDescription(id, name, purpose, classification);
  }
}
