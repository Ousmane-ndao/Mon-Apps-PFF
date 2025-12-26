<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation()
    {
        // Augmenter le temps d'exécution pour la validation avec fichiers
        @set_time_limit(120);
        ini_set('max_execution_time', '120');
    }

    /**
     * Get the validation rules that apply to the request.
     */
    public function rules(): array
    {
        $rules = [
            'nom' => 'required|string|max:255',
            'prenom' => 'required|string|max:255',
            'email' => ['required', 'email', Rule::unique('users', 'email')],
            'password' => 'required|string|min:6|confirmed',
            'telephone' => 'nullable|string|max:20',
            'role' => 'required|in:tuteur,eleve',
        ];

        // Règles spécifiques pour les tuteurs
        if ($this->role === 'tuteur') {
            $rules['presentation'] = 'nullable|string|max:1000';
            $rules['experience'] = 'nullable|string|max:2000';
            // Accepter les tableaux (peuvent être null, array, ou string vide)
            // Le contrôleur normalisera les données
            $rules['langues_enseignees'] = ['nullable'];
            $rules['niveaux_acceptes'] = ['nullable'];
            
            // Informations professionnelles (optionnelles)
            $rules['profession'] = 'nullable|string|max:255';
            $rules['formation_academique'] = 'nullable|string|max:2000';
            $rules['competences_techniques'] = 'nullable|string|max:2000';
            
            // Fichiers (obligatoires)
            $rules['cv_file'] = 'required|file|mimes:pdf,doc,docx|max:5120'; // 5MB max
            $rules['piece_identite_file'] = 'required|file|mimes:pdf,jpg,jpeg,png|max:5120'; // 5MB max
        }

        // Règles spécifiques pour les élèves
        if ($this->role === 'eleve') {
            $rules['niveau_etudes'] = 'nullable|string|max:100';
            $rules['objectifs'] = 'nullable|string|max:1000';
            $rules['matieres_preferees'] = 'nullable|array';
        }

        return $rules;
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'nom.required' => 'Le nom est obligatoire',
            'prenom.required' => 'Le prénom est obligatoire',
            'email.required' => 'L\'email est obligatoire',
            'email.email' => 'L\'email doit être valide',
            'email.unique' => 'Cet email est déjà utilisé',
            'password.required' => 'Le mot de passe est obligatoire',
            'password.min' => 'Le mot de passe doit contenir au moins 6 caractères',
            'password.confirmed' => 'La confirmation du mot de passe ne correspond pas',
            'role.required' => 'Le rôle est obligatoire',
            'role.in' => 'Le rôle doit être tuteur ou eleve',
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


