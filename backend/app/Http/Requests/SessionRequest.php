<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Carbon\Carbon;

class SessionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        $rules = [
            'titre' => 'required|string|max:255',
            'description' => 'nullable|string',
            'duree_minutes' => 'required|integer|min:30|max:240',
            'prix' => 'required|numeric|min:1000',
            'lien_videoconference' => 'nullable|url',
        ];

        // Pour la création, la date doit être dans le futur
        if ($this->isMethod('POST')) {
            $rules['eleve_id'] = 'required|exists:eleves,id';
            $rules['cours_id'] = 'nullable|exists:cours,id';
            $rules['date_heure_debut'] = 'required|date|after:now';
        } else {
            // Pour la modification, la date peut être dans le passé si la session est déjà terminée
            $rules['date_heure_debut'] = 'required|date';
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'titre.required' => 'Le titre de la session est obligatoire',
            'date_heure_debut.required' => 'La date et heure de début sont obligatoires',
            'date_heure_debut.after' => 'La session doit être programmée dans le futur',
            'duree_minutes.required' => 'La durée est obligatoire',
            'duree_minutes.min' => 'La durée minimale est de 30 minutes',
            'duree_minutes.max' => 'La durée maximale est de 4 heures',
            'prix.required' => 'Le prix est obligatoire',
            'prix.min' => 'Le prix minimum est de 1000 CFA',
            'eleve_id.required' => 'L\'élève est obligatoire',
            'eleve_id.exists' => 'L\'élève sélectionné n\'existe pas',
        ];
    }

    protected function prepareForValidation(): void
    {
        // Calculer automatiquement la date de fin
        if ($this->has('date_heure_debut') && $this->has('duree_minutes')) {
            $dateDebut = Carbon::parse($this->date_heure_debut);
            $dateFin = $dateDebut->copy()->addMinutes($this->duree_minutes);
            
            $this->merge([
                'date_heure_fin' => $dateFin->toDateTimeString()
            ]);
        }
    }
}