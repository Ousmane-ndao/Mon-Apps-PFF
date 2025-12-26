<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class LeconRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $rules = [
            'cours_id' => 'nullable|exists:cours,id', // Le cours_id vient du paramètre de route
            'titre' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'contenu' => 'nullable|string',
            'ordre' => 'nullable|integer|min:0',
            'duree_minutes' => 'nullable|integer|min:1|max:600',
            'type' => 'required|in:video,document,texte,exercice,quiz',
            'url_video' => 'nullable|url|required_if:type,video',
            'fichier' => 'nullable|file|mimes:pdf,doc,docx,ppt,pptx,zip,rar|max:51200', // 50MB max
            'est_gratuit' => 'nullable|boolean',
            'est_actif' => 'nullable|boolean',
        ];

        // Pour les mises à jour, cours_id n'est pas obligatoire
        if ($this->isMethod('PUT') || $this->isMethod('PATCH')) {
            $rules['cours_id'] = 'sometimes|exists:cours,id';
            $rules['url_video'] = 'nullable|url';
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'cours_id.required' => 'Le cours est obligatoire',
            'cours_id.exists' => 'Le cours sélectionné n\'existe pas',
            'titre.required' => 'Le titre est obligatoire',
            'titre.max' => 'Le titre ne doit pas dépasser 255 caractères',
            'type.required' => 'Le type de leçon est obligatoire',
            'type.in' => 'Le type de leçon n\'est pas valide',
            'url_video.required_if' => 'L\'URL de la vidéo est obligatoire pour les leçons de type vidéo',
            'url_video.url' => 'L\'URL de la vidéo n\'est pas valide',
            'fichier.file' => 'Le fichier doit être un fichier valide',
            'fichier.mimes' => 'Le fichier doit être de type : PDF, DOC, DOCX, PPT, PPTX, ZIP, RAR',
            'fichier.max' => 'Le fichier ne doit pas dépasser 50 Mo',
            'duree_minutes.min' => 'La durée doit être d\'au moins 1 minute',
            'duree_minutes.max' => 'La durée ne peut pas dépasser 600 minutes',
        ];
    }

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

