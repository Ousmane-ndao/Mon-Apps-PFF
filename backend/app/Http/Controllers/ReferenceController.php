<?php

namespace App\Http\Controllers;

use App\Models\Matiere;
use App\Models\NiveauScolaire;
use Illuminate\Http\JsonResponse;

class ReferenceController extends Controller
{
    /**
     * Obtenir toutes les matières
     */
    public function matieres(): JsonResponse
    {
        $matieres = Matiere::orderBy('nom', 'asc')->get();

        return response()->json([
            'success' => true,
            'matieres' => $matieres
        ]);
    }

    /**
     * Obtenir tous les niveaux scolaires
     */
    public function niveaux(): JsonResponse
    {
        $niveaux = NiveauScolaire::where('actif', true)
            ->ordreCroissant()
            ->get();

        return response()->json([
            'success' => true,
            'niveaux' => $niveaux
        ]);
    }
}

