import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ClientService } from '../../services/clientService';
import { Client } from '../../models';
import { extractError } from '../../utils';

@Component({
  selector: 'app-client-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    @if (loading()) {
      <div class="card state-box"><div><div class="spinner"></div><strong>Chargement du client</strong></div></div>
    } @else {
      @if (error()) { <div class="alert-error">{{ error() }}</div> }
      <section class="page-header">
        <div>
          <h2>{{ isReadOnly ? 'Détail du client' : id ? 'Modifier le client' : 'Nouveau client' }}</h2>
          <p>{{ isReadOnly ? 'Informations enregistrées pour ce client.' : 'Renseignez les informations du client.' }}</p>
        </div>
      </section>
      <form class="card form-card" [formGroup]="form" (ngSubmit)="save()">
        <div class="form-grid">
          <div class="form-field">
            <label>Nom <span class="required">*</span></label>
            <input class="form-control" formControlName="lastName" placeholder="Ex. Ben Salah" />
            @if (form.controls.lastName.invalid && form.controls.lastName.touched) { <span class="field-error">Le nom est obligatoire.</span> }
          </div>
          <div class="form-field">
            <label>Prénom ou raison sociale <span class="required">*</span></label>
            <input class="form-control" formControlName="firstNameOrCompany" placeholder="Ex. Ahmed" />
            @if (form.controls.firstNameOrCompany.invalid && form.controls.firstNameOrCompany.touched) { <span class="field-error">Ce champ est obligatoire.</span> }
          </div>
          <div class="form-field">
            <label>Email <span class="required">*</span></label>
            <input type="email" class="form-control" formControlName="email" placeholder="nom@entreprise.tn" />
            @if (form.controls.email.invalid && form.controls.email.touched) { <span class="field-error">Saisissez une adresse email valide.</span> }
          </div>
          <div class="form-field">
            <label>Téléphone</label>
            <input class="form-control" formControlName="phone" placeholder="+216..." />
          </div>
          <div class="form-field full">
            <label>Adresse</label>
            <textarea class="form-control" rows="3" formControlName="address" placeholder="Adresse complète"></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="secondary-button" type="button" (click)="back()">{{ isReadOnly ? 'Retour' : 'Annuler' }}</button>
          @if (!isReadOnly) {
            <button class="primary-button" type="submit" [disabled]="saving()">{{ saving() ? 'Enregistrement...' : 'Enregistrer' }}</button>
          }
        </div>
      </form>
    }
  `,
})
export class ClientFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private service = inject(ClientService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  id?: number;
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly isReadOnly = this.route.snapshot.data['readonly'] === true;

  form = this.fb.group({
    lastName: ['', Validators.required],
    firstNameOrCompany: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    address: [''],
  });

  ngOnInit() {
    if (this.isReadOnly) this.form.disable();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.id = +idParam;
      this.loading.set(true);
      this.service.getById(this.id).subscribe({
        next: (client) => { this.form.patchValue(client); this.loading.set(false); },
        error: (e) => { this.error.set(extractError(e)); this.loading.set(false); },
      });
    }
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.error.set('');
    const data = this.form.value as Partial<Client>;
    const successMessage = this.id ? 'Client modifié avec succès.' : 'Client créé avec succès.';
    const handlers = {
      next: () => this.router.navigate(['/clients'], { state: { message: successMessage } }),
      error: (e: unknown) => { this.error.set(extractError(e)); this.saving.set(false); },
    };
    if (this.id) this.service.update(this.id, data).subscribe(handlers);
    else this.service.create(data).subscribe(handlers);
  }

  back() { this.router.navigate(['/clients']); }
}
