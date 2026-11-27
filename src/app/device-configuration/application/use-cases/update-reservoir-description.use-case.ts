import { inject, Injectable } from '@angular/core';
import { ReservoirRepository } from '../../domain/ports/reservoir.repository';

@Injectable({ providedIn: 'root' })
export class UpdateReservoirDescriptionUseCase {
  private readonly repository = inject(ReservoirRepository);

  execute(id: string, name: string, location: string) {
    return this.repository.updateDescription(id, name, location);
  }
}
