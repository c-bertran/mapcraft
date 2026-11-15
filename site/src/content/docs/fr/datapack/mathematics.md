---
title: "Mathématique"
description: "Ensemble de fonctions permettant de calculer des opérations et des transformations mathématiques courantes"
---

## Mathématique

> Ensemble de fonctions permettant de calculer des opérations et des transformations mathématiques courantes

### Paramètres

1. `MC_Calc.Input` Entrée principale
2. `MC_Calc.Input2` Entrée secondaire
3. `MC_Calc.Input3` Entrée tertiaire
4. `MC_Calc.Output` Sortie

## Fonctions

#### Absolute

> Renvoie la valeur absolue d'un nombre

```mcfunction
function mapcraft:built_in/math/absolute
```

##### Paramètres

1. `MC_Calc.Input` Nombre à mettre en absolu

#### Cos

> Obtenir le cosinus d'un angle en degrés (échelonné par 100)

```mcfunction
function mapcraft:built_in/math/cos
```

##### Paramètres

1. `MC_Calc.Input` Angle en degrés

#### Pow

> Obtenir la base élevée à la puissance de l'exposant

```mcfunction
function mapcraft:built_in/math/pow
```

##### Paramètres

1. `MC_Calc.Input` Base
2. `MC_Calc.Input2` Exposant

#### Rand

> Obtenir un nombre négatif ou positif aléatoire

```mcfunction
function mapcraft:built_in/math/rand
```

#### Reset

> Réinitialise toutes les variables de l'objet

```mcfunction
function mapcraft:built_in/math/reset
```

Peut être utile en cas de problèmes étranges dans vos calculs, mais il n'est pas nécessaire de l'utiliser en permanence.

#### Sin

> Obtenir le sinus d'un angle en degrés (échelonné par 100)

```mcfunction
function mapcraft:built_in/math/sin
```

##### Paramètres

1. `MC_Calc.Input` Angle en degrés

#### Sqrt

> Obtenir la racine carrée d'un nombre

```mcfunction
function mapcraft:built_in/math/sqrt
```

##### Paramètres

1. `MC_Calc.Input` Nombre à calculer

#### Tan

> Obtenir la tangente d'un angle en degrés

```mcfunction
function mapcraft:built_in/math/tan
```

##### Paramètres

1. `MC_Calc.Input` Angle en degrés

#### Wrap angle

> Convertir n'importe quel angle en l'incluant entre -180 et 180

```mcfunction
function mapcraft:built_in/math/wrap_angle
```

##### Paramètres

1. `MC_Calc.Input` Angle en degrés

## Exemple

1. On souhaiter obtenir un nombre alétoire `>= 0` `function mapcraft:built_in/math/rand<br/>scoreboard players operation Input MC_Calc = Output MC_Calc<br/>function mapcraft:built_in/math/absolute`
2. On souhaite obtenir la racine carée du nombre `75086142` `scoreboard players set Input MC_Calc 75086142<br/>function mapcraft:built_in/math/sqrt`
