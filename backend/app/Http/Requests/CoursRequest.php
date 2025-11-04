<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class CoursRequest extends FormRequest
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
            'matiere_id' => 'required|exists:matieres,id',
            'titre' => 'required|string|max:255',
            'description' => 'required|string|max:5000',
            'duree_minutes' => 'required|integer|min:15|max:480',
            'prix' => 'required|numeric|min:0',
            'statut' => 'nullable|in:brouillon,publie,archive',
            'niveaux_cibles' => 'nullable|array',
            'niveaux_ids' => 'nullable|array',
            'niveaux_ids.*' => 'exists:niveaux_scolaires,id',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'matiere_id.required' => 'La matière est obligatoire',
            'matiere_id.exists' => 'La matière sélectionnée n\'existe pas',
            'titre.required' => 'Le titre est obligatoire',
            'description.required' => 'La description est obligatoire',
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


