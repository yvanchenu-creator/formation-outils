/* =====================================================================
   CONTENU PÉDAGOGIQUE COMMUN À TOUS LES OUTILS
   ---------------------------------------------------------------------
   Modifier ici = modifié partout (ampèremètre, quiz, escape game...).
   ===================================================================== */

window.CONTENU = {

  /* Les 4 règles de sécurité (ordre et formulation de la formation). */
  regles: [
    "Vérifier le téléphone avant et après la réparation",
    "Éteindre le téléphone si possible",
    "Retirer le tiroir SIM",
    "Débrancher la batterie dès que possible"
  ],

  /* Les leviers de vente. */
  leviers: [
    "Diagnostic gratuit (avec prévente)",
    "Conservation des données",
    "Garantie à vie (hors casse et oxydation)",
    "Réparation express en 30 min",
    "Paiement en 3X sans frais dès 150 €",
    "Batteries garanties 6 mois (pas à vie)"
  ],

  /* Méthode de diagnostic en entonnoir : du plus général au plus précis.
     ⚠ À VALIDER PAR LE FORMATEUR : libellés et nombre d'étapes proposés
     d'après la description "méthode en entonnoir" ; ajustez-les pour
     qu'ils correspondent exactement à votre support de cours.
     Les scénarios font référence à ces étapes par leur numéro (0 à 5). */
  entonnoir: [
    "Écouter le client et observer",
    "Vérifier les fonctions avant réparation",
    "Tests externes simples (câble, chargeur, connecteur)",
    "Mesure à l'ampèremètre USB",
    "Isoler avec des pièces témoins",
    "Carte mère / micro-soudure"
  ]
};
