# ✅ Correction : Table niveaux_scolaires

## 🐛 Problème

Erreur SQL :
```
SQLSTATE[42S02]: Base table or view not found: 1146 
Table 'kaydiagueteam.niveau_scolaires' doesn't exist
```

**Cause** : Laravel cherche la table `niveau_scolaires` (singulier) alors que la table s'appelle `niveaux_scolaires` (pluriel).

---

## ✅ Solution Appliquée

### 1. **Modèle NiveauScolaire.php**
Ajout de la propriété `$table` pour spécifier explicitement le nom de la table :

```php
protected $table = 'niveaux_scolaires';
```

### 2. **Modèle Cours.php**
Spécification explicite des clés étrangères dans la relation `belongsToMany` :

```php
public function niveauxScolaires()
{
    return $this->belongsToMany(NiveauScolaire::class, 'cours_niveaux', 'cours_id', 'niveau_scolaire_id')
                ->withTimestamps();
}
```

### 3. **Modèle NiveauScolaire.php**
Correction de la relation inverse :

```php
public function cours()
{
    return $this->belongsToMany(Cours::class, 'cours_niveaux', 'niveau_scolaire_id', 'cours_id')
                ->withTimestamps();
}
```

---

## 🔍 Pourquoi ce problème ?

Laravel utilise des conventions de nommage :
- Pour un modèle `NiveauScolaire`, il cherche la table `niveau_scolaires` (singulier + pluriel)
- Mais notre table s'appelle `niveaux_scolaires` (pluriel correct en français)

**Solution** : Spécifier explicitement le nom de la table avec `protected $table`.

---

## ✅ Test

Après cette correction, les requêtes suivantes devraient fonctionner :

```php
// Dans un contrôleur
$cours = Cours::with('niveauxScolaires')->find(1);
$niveaux = $cours->niveauxScolaires; // ✅ Fonctionne maintenant

$niveau = NiveauScolaire::find(1);
$cours = $niveau->cours; // ✅ Fonctionne maintenant
```

---

**Correction terminée ! ✅**

