<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RessourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        $rules = [
            'nom_fichier' => 'required|string|max:255',
            'type_fichier' => 'required|in:document,video,image,audio',
            'description' => 'nullable|string',
            'visible_eleve' => 'boolean',
        ];

        if ($this->isMethod('POST')) {
            $rules['session_id'] = 'nullable|exists:sessions,id';
            $rules['cours_id'] = 'nullable|exists:cours,id';
            $rules['fichier'] = 'required_without:url_fichier|file|max:51200'; // 50MB max
            $rules['url_fichier'] = 'required_without:fichier|url';
        } else {
            $rules['fichier'] = 'nullable|file|max:51200';
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'nom_fichier.required' => 'Le nom du fichier est obligatoire',
            'type_fichier.required' => 'Le type de fichier est obligatoire',
            'type_fichier.in' => 'Type de fichier non supporté',
            'fichier.required_without' => 'Un fichier ou une URL est obligatoire',
            'fichier.max' => 'Le fichier ne peut pas dépasser 50MB',
            'session_id.exists' => 'La session sélectionnée n\'existe pas',
            'cours_id.exists' => 'Le cours sélectionné n\'existe pas',
        ];
    }
}