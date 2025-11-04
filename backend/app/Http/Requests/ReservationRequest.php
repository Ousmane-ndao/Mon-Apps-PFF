<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class ReservationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        return [
            'tuteur_id' => 'required|exists:tuteurs,id',
            'cours_id' => 'nullable|exists:cours,id',
            'date_heure_souhaitee' => 'required|date|after:now',
            'duree_minutes' => 'required|integer|min:15|max:480',
            'prix' => 'required|numeric|min:0',
            'notes' => 'nullable|string|max:1000',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'tuteur_id.required' => 'Le tuteur est obligatoire',
            'tuteur_id.exists' => 'Le tuteur sélectionné n\'existe pas',
            'cours_id.exists' => 'Le cours sélectionné n\'existe pas',
            'date_heure_souhaitee.required' => 'La date et l\'heure sont obligatoires',
            'date_heure_souhaitee.date' => 'La date doit être valide',
            'date_heure_souhaitee.after' => 'La date doit être dans le futur',
            'duree_minutes.required' => 'La durée est obligatoire',
            'duree_minutes.min' => 'La durée doit être d\'au moins 15 minutes',
            'duree_minutes.max' => 'La durée ne peut pas dépasser 8 heures',
            'prix.required' => 'Le prix est obligatoire',
            'prix.min' => 'Le prix doit être supérieur ou égal à 0',
        ];
    }

    /**
     * Handle a failed validation attempt.
     */
    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(
            response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $validator->errors()
            ], 422)
        );
    }
}


