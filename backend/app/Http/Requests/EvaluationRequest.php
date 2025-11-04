<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class EvaluationRequest extends FormRequest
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
            'session_id' => 'required|exists:sessions,id',
            'note_globale' => 'required|numeric|min:0|max:10',
            'critere_pedagogie' => 'required|integer|min:1|max:5',
            'critere_ponctualite' => 'required|integer|min:1|max:5',
            'critere_patience' => 'required|integer|min:1|max:5',
            'critere_clarte' => 'required|integer|min:1|max:5',
            'commentaire' => 'nullable|string|max:2000',
            'est_visible' => 'nullable|boolean',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'session_id.required' => 'La session est obligatoire',
            'session_id.exists' => 'La session sélectionnée n\'existe pas',
            'note_globale.required' => 'La note globale est obligatoire',
            'note_globale.numeric' => 'La note doit être un nombre',
            'note_globale.min' => 'La note ne peut pas être inférieure à 0',
            'note_globale.max' => 'La note ne peut pas être supérieure à 10',
            'critere_pedagogie.required' => 'L\'évaluation de la pédagogie est obligatoire',
            'critere_pedagogie.integer' => 'L\'évaluation doit être un nombre entier',
            'critere_pedagogie.min' => 'L\'évaluation doit être au moins 1',
            'critere_pedagogie.max' => 'L\'évaluation ne peut pas dépasser 5',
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


