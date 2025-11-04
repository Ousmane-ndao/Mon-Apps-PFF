<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class PaiementRequest extends FormRequest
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
            'type_paiement' => 'required|in:session,abonnement,recharge',
            'reference_id' => 'nullable|integer',
            'montant' => 'required|numeric|min:0.01',
            'methode_paiement' => 'required|in:stripe,orange_money,wave,carte_bancaire',
            'numero_telephone' => 'required_if:methode_paiement,orange_money|required_if:methode_paiement,wave|nullable|string|max:20',
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'type_paiement.required' => 'Le type de paiement est obligatoire',
            'type_paiement.in' => 'Le type de paiement est invalide',
            'montant.required' => 'Le montant est obligatoire',
            'montant.numeric' => 'Le montant doit être un nombre',
            'montant.min' => 'Le montant doit être supérieur à 0',
            'methode_paiement.required' => 'La méthode de paiement est obligatoire',
            'methode_paiement.in' => 'La méthode de paiement est invalide',
            'numero_telephone.required_if' => 'Le numéro de téléphone est obligatoire pour cette méthode de paiement',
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


