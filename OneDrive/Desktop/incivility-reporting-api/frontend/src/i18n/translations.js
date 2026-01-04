export const translations = {
  fr: {
    translation: {
      // Navigation
      nav: {
        report: 'Signaler',
        login: 'Se connecter',
        signup: "S'inscrire",
        official_login: 'Espace Responsable',
        about: 'À propos',
        statistics: 'Statistiques',
        dashboard: 'Tableau de bord',
        myReports: 'Mes signalements',
        newReport: 'Nouveau signalement',
        logout: 'Déconnexion'
      },
      
      // Landing page
      landing: {
        officials_space: 'Responsables Municipaux',
        citizen_space: 'Citoyens',
        anonymous_reporting: 'Signalement Anonyme',
        
        hero_title: 'Ensemble pour une municipalité plus propre, plus sûre, plus responsable',
        hero_subtitle: 'Signalez les incivilités. Suivez les actions. Améliorez votre ville.',
        hero_description: 'Reporty permet aux citoyens tunisiens de signaler facilement les problèmes urbains (déchets, routes, éclairage, nuisances…) et aux municipalités d\'agir efficacement.',
        btn_report: 'Signaler un incident maintenant',
        btn_signup: 'Créer un compte',
        btn_guest: 'Continuer en tant qu\'invité',
        viewMap: 'Voir la carte',
        
        how_it_works: 'Comment ça marche',
        how_it_works_subtitle: 'Signaler une incivilité n\'a jamais été aussi simple',
        step1_title: 'Localisez',
        step1_desc: 'Épinglez précisément l\'incident sur la carte interactive (GPS ou sélection manuelle)',
        step2_title: 'Signalez',
        step2_desc: 'Ajoutez une photo, une description claire et une catégorie (déchets, voirie, éclairage, nuisances, etc.)',
        step3_title: 'Suivez',
        step3_desc: 'Recevez des notifications et suivez l\'avancement en temps réel (en cours, traité, résolu)',
        
        features_title: 'Fonctionnalités Clés',
        feature1_title: 'Temps réel',
        feature1_desc: 'Notifications instantanées à chaque mise à jour',
        feature2_title: 'Validation communautaire',
        feature2_desc: 'Les citoyens confirment les incidents pour plus de fiabilité',
        feature3_title: 'Transparence totale',
        feature3_desc: 'Suivi public des signalements et des résolutions',
        feature4_title: 'Carte interactive',
        feature4_desc: 'Visualisez les incivilités autour de vous en temps réel',
        feature5_title: 'Système de récompenses',
        feature5_desc: 'Gagnez des points pour chaque contribution utile',
        feature6_title: '100% Mobile',
        feature6_desc: 'Accessible sur smartphone, tablette et ordinateur',
        
        benefits_citizens: 'Pour les Citoyens',
        benefits_citizens_subtitle: 'Votre voix compte. Votre action a un impact.',
        benefit1: 'Signalez une incivilité en moins de 2 minutes',
        benefit2: 'Suivez l\'évolution de vos signalements en toute transparence',
        benefit3: 'Améliorez la qualité de vie de votre quartier',
        benefit4: 'Validez et soutenez les signalements de votre communauté',
        benefit5: 'Commentez les interventions et résolutions',
        benefit6: 'Respect total de la vie privée et anonymat possible',
        
        benefits_municipalities: 'Pour les Municipalités',
        benefits_municipalities_subtitle: 'Un outil intelligent pour une gestion urbaine efficace',
        municipal_benefit1: 'Centralisation de tous les signalements citoyens',
        municipal_benefit2: 'Analyse intelligente (IA) des problèmes récurrents',
        municipal_benefit3: 'Suivi budgétaire et opérationnel en temps réel',
        municipal_benefit4: 'Meilleure allocation des équipes sur le terrain',
        municipal_benefit5: 'Tableaux de bord analytiques clairs et actionnables',
        municipal_benefit6: 'Priorisation automatique selon l\'impact et l\'urgence',
        
        stats_title: 'Reporty en chiffres',
        stat_incidents: 'Incidents résolus',
        stat_citizens: 'Citoyens actifs',
        stat_municipalities: 'Municipalités partenaires',
        stat_resolution_time: 'Temps moyen de résolution',
        stat_days: 'jours',
        stats_reports: 'Incidents Résolus',
        stats_citizens: 'Citoyens Actifs',
        stats_municipalities: 'Municipalités',
        stats_resolution: 'Résolution moyenne',
        
        cta_title: 'Prêt à améliorer votre municipalité dès aujourd\'hui ?',
        cta_subtitle: 'Chaque signalement compte. Chaque action améliore la ville.',
        cta_button: 'Commencer maintenant',
        cta_start: 'Commencer Maintenant',
        cta_learn: 'En savoir plus',
        
        footer_description: 'Plateforme collaborative pour améliorer nos municipalités ensemble.',
        footer_links: 'Liens Rapides',
        footer_about: 'À propos',
        footer_contact: 'Contact',
        footer_terms: 'Conditions d\'utilisation',
        footer_privacy: 'Politique de confidentialité',
        footer_official: 'Pour les municipalités',
        footer_rights: 'Tous droits réservés'
      },
      
      // Auth
      auth: {
        email: 'Adresse e-mail',
        password: 'Mot de passe',
        confirm_password: 'Confirmer le mot de passe',
        full_name: 'Nom complet',
        municipality: 'Municipalité',
        select_municipality: 'Choisir une municipalité',
        remember_me: 'Se souvenir de moi',
        forgot_password: 'Mot de passe oublié?',
        no_account: 'Pas encore de compte?',
        have_account: 'Déjà un compte?',
        accept_terms: 'J\'accepte les conditions d\'utilisation',
        
        login_title: 'Connexion Citoyen',
        signup_title: 'Créer un compte citoyen',
        login_btn: 'Se connecter',
        signup_btn: 'Créer mon compte',
        
        official_login_title: 'Connexion Responsable',
        official_email: 'Email professionnel',
        official_login_btn: 'Connexion sécurisée',
        first_time: 'Première connexion?',
        
        verification_sent: 'Email de vérification envoyé',
        check_email: 'Vérifiez votre boîte mail',
        verification_success: 'Email vérifié avec succès!',
        access_dashboard: 'Accéder à mon tableau de bord',
        resend_email: 'Renvoyer l\'email',
        
        password_requirements: 'Le mot de passe doit contenir au moins 12 caractères, une majuscule, une minuscule et un symbole',
        
        error_invalid_credentials: 'Email ou mot de passe incorrect',
        error_email_exists: 'Cet email est déjà utilisé',
        error_weak_password: 'Mot de passe trop faible',
        code_label: 'Code de vérification',
        code_placeholder: 'Entrez les 6 chiffres',
        submit_code: 'Valider le code',
        code_instructions: 'Saisissez le code à 6 chiffres reçu par e-mail.',
        code_expiry_notice: 'Ce code expire dans 15 minutes.',
        code_expires_at: 'Expiration à {{time}}',
        code_attempts_left: 'Tentatives restantes : {{count}}',
        code_invalid: 'Code de vérification invalide.',
        code_expired: 'Le code a expiré. Demandez un nouveau code.',
        resend_email_sent: 'Nouveau code envoyé.',
        resend_limit_reached: 'Vous avez atteint la limite de renvois.',
        verification_context_missing: 'Session de vérification introuvable, veuillez recommencer l\'inscription.'
      },
      
      // Common
      common: {
        loading: 'Chargement...',
        submit: 'Soumettre',
        cancel: 'Annuler',
        save: 'Enregistrer',
        delete: 'Supprimer',
        edit: 'Modifier',
        close: 'Fermer',
        search: 'Rechercher',
        filter: 'Filtrer',
        export: 'Exporter',
        print: 'Imprimer',
        back: 'Retour',
        next: 'Suivant',
        previous: 'Précédent',
        yes: 'Oui',
        no: 'Non',
        confirm: 'Confirmer',
        error: 'Erreur',
        success: 'Succès',
        warning: 'Attention',
        info: 'Information',
        unknown: 'Inconnu',
        time: {
          justNow: 'À l\'instant',
          minutesAgo: '{{count}} minute',
          minutesAgo_plural: '{{count}} minutes',
          hoursAgo: '{{count}} heure',
          hoursAgo_plural: '{{count}} heures',
          daysAgo: '{{count}} jour',
          daysAgo_plural: '{{count}} jours'
        }
      },
      
      // Reports
      reports: {
        photos: 'Photos',
        photos: 'Photos',
        status: {
          pending: 'En attente',
          in_progress: 'En cours',
          received: 'Reçu',
          resolved: 'Résolu',
          rejected: 'Rejeté',
          validated: 'Validé'
        },
        reportedOn: 'Signalé le',
        statusLabel: 'État',
        severity: {
          low: 'Faible',
          medium: 'Moyen',
          high: 'Élevé',
          critical: 'Critique'
        },
        validations: 'validations',
        morePhotos: 'photos',
        assigned: 'Assigné',
        resolutionNotes: 'Notes de résolution',
        
        create: {
          title: 'Créer un signalement',
          subtitle: 'Aidez votre municipalité à résoudre les problèmes',
          steps: {
            mode: 'Mode de dépôt',
            municipality: 'Municipalité',
            location: 'Localisation',
            category: 'Catégorie',
            details: 'Détails',
            photos: 'Photos'
          },
          selectMunicipality: 'Sélectionnez la municipalité',
          municipalityHint: 'Choisissez la municipalité concernée par le problème',
          governorateLabel: 'Gouvernorat',
          selectGovernoratePlaceholder: 'Choisir un gouvernorat',
          municipalityLabel: 'Municipalité',
          selectMunicipalityPlaceholder: 'Choisir une municipalité',
          selectedMunicipalitySummary: 'Municipalité sélectionnée',
          chooseModeTitle: 'Comment souhaitez-vous soumettre votre signalement ?',
          chooseModeHint: 'Choisissez de rester anonyme ou connectez-vous pour suivre ce signalement.',
          accountModeHint: 'Vous serez redirigé vers la page de connexion pour poursuivre avec votre compte.',
          pinLocation: 'Épinglez l\'emplacement',
          locationHint: 'Cliquez sur la carte ou utilisez votre position actuelle',
          locationMunicipalitySummary: 'Municipalité ciblée',
          noLocationSelected: 'Sélectionnez un point sur la carte pour confirmer l\'emplacement.',
          locationSelected: 'Emplacement sélectionné',
          coordinates: 'Coordonnées',
          useMyLocation: 'Utiliser ma position',
          gettingLocation: 'Récupération de votre position...',
          locationDetected: 'Position détectée',
          selectCategory: 'Sélectionnez la catégorie',
          categoryHint: 'Choisissez la catégorie qui correspond le mieux au problème',
          addDetails: 'Ajoutez les détails',
          detailsHint: 'Décrivez le problème de manière claire et précise',
          titleLabel: 'Titre du signalement',
          titlePlaceholder: 'Ex: Nid-de-poule sur Avenue Habib Bourguiba',
          titleHint: 'Un titre court et descriptif',
          descriptionLabel: 'Description',
          descriptionPlaceholder: 'Décrivez le problème en détail...',
          descriptionHint: 'Plus de détails aident à résoudre le problème rapidement',
          addPhotos: 'Ajoutez des photos',
          photosHint: 'Les photos aident à mieux comprendre le problème (optionnel)',
          dragDropPhotos: 'Glissez-déposez vos photos ici',
          or: 'ou',
          selectPhotos: 'Sélectionner des photos',
          photoLimits: 'Maximum {{max}} photos (JPG, PNG, WebP - 5 MB max chacune)',
          privacyTitle: 'Visibilité du signalement',
          privacyAnonymousLabel: 'Soumettre anonymement',
          privacyAnonymousHint: 'Vous ne pourrez pas suivre ce signalement dans votre tableau de bord. Pour consulter son évolution, recherchez-le dans le tableau public des signalements.',
          privacyLoginLabel: 'Se connecter pour suivre ce signalement',
          privacyLoginHint: 'Connectez-vous ou créez un compte pour retrouver automatiquement ce signalement dans votre tableau de bord citoyen.',
          privacyLoginCta: 'Se connecter',
          privacyAccountNotice: 'Ce signalement sera associé à votre compte citoyen.',
          loginRedirecting: 'Redirection vers la page de connexion...',
          captchaTitle: 'Vérification de sécurité',
          captchaHint: 'Confirmez que vous êtes un humain avant de soumettre le signalement.',
          captchaMissing: 'Captcha indisponible. Veuillez réessayer plus tard.',
          anonymousSubmitInfo: 'Signalement transmis à la municipalité. Notez son numéro pour le retrouver dans le tableau public.',
          submit: 'Soumettre le signalement',
          submitting: 'Envoi en cours...',
          success: 'Signalement créé avec succès !',
          errors: {
            selectMunicipality: 'Veuillez sélectionner une municipalité',
            selectSubmissionMode: 'Veuillez choisir un mode de dépôt',
            selectLocation: 'Veuillez épingler l\'emplacement sur la carte',
            selectCategory: 'Veuillez sélectionner une catégorie',
            enterTitle: 'Veuillez entrer un titre',
            enterDescription: 'Veuillez entrer une description',
            titleTooShort: 'Le titre doit contenir au moins 10 caractères',
            descriptionTooShort: 'La description doit contenir au moins 50 caractères',
            tooManyPhotos: 'Maximum {{max}} photos autorisées',
            geolocationNotSupported: 'La géolocalisation n\'est pas supportée',
            geolocationFailed: 'Impossible de récupérer votre position',
            loadMunicipalitiesFailed: 'Échec du chargement des municipalités',
            loadCategoriesFailed: 'Échec du chargement des catégories',
            submitFailed: 'Échec de l\'envoi du signalement',
            captchaRequired: 'Veuillez valider le captcha avant de soumettre.',
            captchaLoadFailed: 'Impossible de charger la vérification de sécurité. Actualisez la page.',
            captchaInvalidConfiguration: 'Captcha mal configuré. Vérifiez la clé reCAPTCHA du site.'
          }
        },
        
        myReports: {
          title: 'Mes signalements',
          subtitle: 'Suivez l\'état de vos signalements',
          newReport: 'Nouveau signalement',
          searchPlaceholder: 'Rechercher par titre, catégorie...',
          filters: {
            all: 'Tous les statuts',
            byDate: 'Trier par date'
          },
          noReports: 'Aucun signalement',
          noReportsHint: 'Vous n\'avez pas encore créé de signalement',
          createFirstReport: 'Créer mon premier signalement',
          errors: {
            loadFailed: 'Échec du chargement des signalements'
          }
        },
        
        details: {
          editReport: 'Modifier le signalement',
          description: 'Description',
          photos: 'Photos',
          location: 'Localisation',
          validatedBy: '{{count}} personne a validé ce signalement',
          validatedBy_plural: '{{count}} personnes ont validé ce signalement',
          communityConfirmed: 'Cet incident a été confirmé par la communauté',
          resolutionNotes: 'Notes de résolution',
          resolvedOn: 'Résolu le',
          reportInfo: 'Informations du signalement',
          reportId: 'N° de signalement',
          municipality: 'Municipalité',
          category: 'Catégorie',
          priority: 'Priorité',
          assignedTo: 'Assigné à',
          worker: 'Ouvrier',
          backToDashboard: 'Retour au tableau de bord',
          timeline: 'Chronologie',
          addComment: 'Ajouter un commentaire',
          errors: {
            loadFailed: 'Échec du chargement du signalement'
          }
        },
        
        timeline: {
          created: 'Signalement créé',
          validated: 'Validé par la communauté',
          assigned: 'Assigné à un ouvrier',
          inProgress: 'Travaux en cours',
          resolved: 'Problème résolu'
        }      },
      
      // Citizen Dashboard
      citizen: {
        dashboard: 'Tableau de bord',
        welcome: 'Bienvenue sur votre tableau de bord',
        myReports: 'Mes signalements',
        resolved: 'Résolus',
        pending: 'En attente',
        validated: 'Validés',
        inProgress: 'En cours',
        validations: 'Validations',
        newReport: 'Nouveau signalement',
        newReportDesc: 'Signalez un nouveau problème',
        validateNearby: 'Commenter à proximité',
        validateNearbyDesc: 'Aidez à commenter les signalements près de chez vous',
        comments: 'Commentaires',
        viewHeatmap: 'Voir la carte',
        viewHeatmapDesc: 'Visualisez tous les incidents sur la carte',
        recentReports: 'Signalements récents',
        notifications: 'Notifications',
        noReports: 'Aucun signalement pour le moment',
        createFirst: 'Créer mon premier signalement',
        noNotifications: 'Aucune notification'
      },
      
      // Validation
      validation: {
        title: 'Valider les signalements à proximité',
        subtitle: 'Aidez votre communauté à valider les signalements',
        distance: 'Distance',
        detectLocation: 'Détecter ma position',
        detectingLocation: 'Détection en cours...',
        noReports: 'Aucun signalement à proximité',
        noReportsHint: 'Parfait ! Aucun signalement non validé dans votre zone',
        validate: 'Commenter pour confirmer l\'incident',
        popupConfirm: 'Commenter validation',
        errors: {
          geolocationNotSupported: 'Géolocalisation non supportée',
          locationFailed: 'Échec de la détection de position',
          loadFailed: 'Échec du chargement des signalements',
          photosRequired: 'Veuillez ajouter au moins une photo',
          commentRequired: 'Veuillez saisir un commentaire',
          submitFailed: 'Échec de l\'envoi, veuillez réessayer'
        },
        validateReport: 'Valider le signalement',
        validateHint: 'Fournissez des preuves (photos) et une description courte pour confirmer cet incident.',
        description: 'Description (optionnelle)',
        proposeResolution: 'Commenter une résolution',
        popupPropose: 'Commenter résolution',
        proposeResolutionHint: 'Fournissez des photos et un commentaire décrivant la résolution proposée.',
        comment: 'Commentaire',
        submitResolution: 'Soumettre la proposition',
        success: {
          confirmed: 'Merci — votre confirmation a été enregistrée',
          resolved: 'Merci — votre proposition de résolution a été soumise'
        },
      },
      photos: {
        original: 'Photos originales',
        validation: 'Photos de validation',
        resolution: 'Photos de résolution'
      },
      
      // Heatmap
      heatmap: {
        title: 'Carte des incidents',
        viewPhotos: 'Voir photos',
        reset: 'Réinitialiser',
        filters: 'Filtres',
        filtersTitle: 'Filtrer les signalements',
        status: 'Statut',
        category: 'Catégorie',
        severity: 'Gravité',
        allStatuses: 'Tous les statuts',
        allCategories: 'Toutes les catégories',
        allSeverities: 'Toutes les gravités',
        legend: 'Légende',
        totalReports: 'Total des signalements',
        visible: 'Visibles',
        viewDetails: 'Voir les détails',
        errors: {
          loadFailed: 'Échec du chargement des signalements'
        }
      },
      
      // Mayor
      mayor: {
        dashboard: 'Tableau de bord Maire',
        welcome: 'Bienvenue Monsieur/Madame le Maire',
        totalReports: 'Total des signalements',
        activeIncidents: 'Incidents actifs',
        resolvedThisMonth: 'Résolus ce mois-ci',
        avgResolutionTime: 'Temps moyen de résolution',
        aiSuggestions: 'Suggestions IA',
        recentReports: 'Signalements récents',
        budget: 'Budget',
        quickActions: 'Actions rapides',
        viewReports: 'Voir les signalements',
        manageDepartments: 'Gérer les départements',
        manageResources: 'Gérer les ressources',
        analytics: 'Analytiques',
        pendingApprovals: 'Approbations en attente'
      },
      
      // Department Head
      deptHead: {
        dashboard: 'Tableau de bord Chef de département',
        welcome: 'Bienvenue Chef de département',
        assignedIncidents: 'Incidents assignés',
        assignedToMe: 'Assignés à moi',
        inProgress: 'En cours',
        resolvedToday: 'Résolus aujourd\'hui',
        activeWorkers: 'Agents actifs',
        workers: 'Agents',
        resources: 'Ressources',
        quickActions: 'Actions rapides',
        allReports: 'Tous les signalements',
        manageWorkers: 'Gérer les agents',
        manageResources: 'Gérer les ressources',
        noIncidents: 'Aucun incident',
        assign: 'Assigner',
        assignWorker: 'Assigner un agent',
        selectWorker: 'Sélectionner un agent',
        priority: 'Priorité',
        notes: 'Notes',
        notesPlaceholder: 'Ajouter des notes pour l\'agent...',
        assignmentSuccess: 'Assignation réussie',
        errors: {
          loadFailed: 'Échec du chargement',
          selectWorker: 'Veuillez sélectionner un agent',
          assignFailed: 'Échec de l\'assignation'
        }
      },
      
      // Worker
      worker: {
        dashboard: 'Tableau de bord Agent',
        welcome: 'Bienvenue',
        assignedTasks: 'Tâches assignées',
        inProgress: 'En cours',
        completedToday: 'Complétées aujourd\'hui',
        myTasks: 'Mes tâches',
        assigned: 'Assignées',
        completed: 'Complétées',
        noTasks: 'Aucune tâche',
        location: 'Localisation',
        updateStatus: 'Mettre à jour le statut',
        addNotes: 'Ajouter des notes...',
        completionPhotos: 'Photos d\'achèvement',
        reportPhotos: 'Photos du signalement',
        instructions: 'Instructions',
        updateSuccess: 'Mise à jour réussie',
        errors: {
          loadFailed: 'Échec du chargement des tâches',
          updateFailed: 'Échec de la mise à jour'
        }      }
    }
  },
  
  en: {
    translation: {
      nav: {
        report: 'Report',
        login: 'Sign In',
        signup: 'Sign Up',
        official_login: 'Official Login',
        about: 'About',
        statistics: 'Statistics',
        dashboard: 'Dashboard',
        myReports: 'My Reports',
        newReport: 'New Report',
        logout: 'Logout'
      },
      
      landing: {
        officials_space: 'Municipal Officials',
        citizen_space: 'Citizens',
        anonymous_reporting: 'Anonymous Report',
        hero_title: 'Together for a cleaner, safer, more responsible municipality',
        hero_subtitle: 'Report civic issues. Track actions. Improve your city.',
        hero_description: 'Reporty allows Tunisian citizens to easily report urban issues (waste, roads, lighting, disturbances…) and enables municipalities to act efficiently.',
        btn_report: 'Report an incident now',
        btn_signup: 'Create an account',
        btn_guest: 'Continue as guest',
        viewMap: 'View Map',
        
        how_it_works: 'How it works',
        how_it_works_subtitle: 'Reporting a civic issue has never been easier',
        step1_title: 'Locate',
        step1_desc: 'Precisely pin the incident on the interactive map (GPS or manual selection)',
        step2_title: 'Report',
        step2_desc: 'Add a photo, a clear description, and a category (waste, roads, lighting, disturbances, etc.)',
        step3_title: 'Track',
        step3_desc: 'Receive notifications and follow progress in real time (pending, in progress, resolved)',
        
        features_title: 'Key Features',
        feature1_title: 'Real-time',
        feature1_desc: 'Instant notifications for every update',
        feature2_title: 'Community validation',
        feature2_desc: 'Citizens confirm incidents for greater reliability',
        feature3_title: 'Total transparency',
        feature3_desc: 'Public tracking of reports and resolutions',
        feature4_title: 'Interactive map',
        feature4_desc: 'View nearby civic issues in real time',
        feature5_title: 'Reward system',
        feature5_desc: 'Earn points for every useful contribution',
        feature6_title: '100% Mobile',
        feature6_desc: 'Accessible on smartphone, tablet, and computer',
        
        benefits_citizens: 'For Citizens',
        benefits_citizens_subtitle: 'Your voice matters. Your action makes an impact.',
        benefit1: 'Report a civic issue in under 2 minutes',
        benefit2: 'Track the progress of your reports with full transparency',
        benefit3: 'Improve the quality of life in your neighborhood',
        benefit4: 'Validate and support reports from your community',
        benefit5: 'Comment on interventions and resolutions',
        benefit6: 'Full respect for privacy, with optional anonymity',
        
        benefits_municipalities: 'For Municipalities',
        benefits_municipalities_subtitle: 'A smart tool for efficient urban management',
        municipal_benefit1: 'Centralization of all citizen reports',
        municipal_benefit2: 'Intelligent (AI-powered) analysis of recurring issues',
        municipal_benefit3: 'Real-time budgetary and operational tracking',
        municipal_benefit4: 'Better allocation of field teams',
        municipal_benefit5: 'Clear, actionable analytical dashboards',
        municipal_benefit6: 'Automatic prioritization based on impact and urgency',
        
        stats_title: 'Reporty in Numbers',
        stat_incidents: 'Resolved incidents',
        stat_citizens: 'Active citizens',
        stat_municipalities: 'Partner municipalities',
        stat_resolution_time: 'Average resolution time',
        stat_days: 'days',
        stats_reports: 'Resolved incidents',
        stats_citizens: 'Active citizens',
        stats_municipalities: 'Partner municipalities',
        stats_resolution: 'Average resolution time',
        stats_days: 'days',
        
        cta_title: 'Ready to improve your municipality today?',
        cta_subtitle: 'Every report matters. Every action improves the city.',
        cta_start: 'Get started now',
        cta_button: 'Get started now',
        cta_learn: 'Learn More',
        
        footer_description: 'A collaborative platform to improve our municipalities together.',
        footer_about: 'About',
        footer_contact: 'Contact',
        footer_terms: 'Terms',
        footer_privacy: 'Privacy',
        footer_official: 'For municipalities',
        footer_rights: 'All rights reserved'
      },
      
      auth: {
        email: 'Email address',
        password: 'Password',
        confirm_password: 'Confirm password',
        full_name: 'Full name',
        municipality: 'Municipality',
        select_municipality: 'Select municipality',
        remember_me: 'Remember me',
        forgot_password: 'Forgot password?',
        no_account: 'Don\'t have an account?',
        have_account: 'Already have an account?',
        accept_terms: 'I accept the terms of use',
        
        login_title: 'Citizen Login',
        signup_title: 'Create citizen account',
        login_btn: 'Sign In',
        signup_btn: 'Create Account',
        
        official_login_title: 'Official Login',
        official_email: 'Professional email',
        official_login_btn: 'Secure Login',
        first_time: 'First time?',
        
        verification_sent: 'Verification email sent',
        check_email: 'Check your mailbox',
        verification_success: 'Email verified successfully!',
        access_dashboard: 'Access my dashboard',
        resend_email: 'Resend email',
        
        password_requirements: 'Password must contain at least 12 characters, one uppercase, one lowercase, and one symbol',
        
        error_invalid_credentials: 'Invalid email or password',
        error_email_exists: 'This email is already in use',
        error_weak_password: 'Password too weak',
        code_label: 'Verification code',
        code_placeholder: 'Enter the 6 digits',
        submit_code: 'Verify code',
        code_instructions: 'Enter the 6-digit code you received by email.',
        code_expiry_notice: 'This code expires in 15 minutes.',
        code_expires_at: 'Expires at {{time}}',
        code_attempts_left: 'Attempts remaining: {{count}}',
        code_invalid: 'Invalid verification code.',
        code_expired: 'The code has expired. Please request a new one.',
        resend_email_sent: 'A new code has been sent.',
        resend_limit_reached: 'You have reached the resend limit.',
        verification_context_missing: 'Verification session not found. Please register again.'
      },
      
      common: {
        loading: 'Loading...',
        submit: 'Submit',
        cancel: 'Cancel',
        save: 'Save',
        delete: 'Delete',
        edit: 'Edit',
        close: 'Close',
        search: 'Search',
        filter: 'Filter',
        export: 'Export',
        print: 'Print',
        back: 'Back',
        next: 'Next',
        previous: 'Previous',
        yes: 'Yes',
        no: 'No',
        confirm: 'Confirm',
        error: 'Error',
        success: 'Success',
        warning: 'Warning',
        info: 'Information',
        unknown: 'Unknown',
        time: {
          justNow: 'Just now',
          minutesAgo: '{{count}} minute ago',
          minutesAgo_plural: '{{count}} minutes ago',
          hoursAgo: '{{count}} hour ago',
          hoursAgo_plural: '{{count}} hours ago',
          daysAgo: '{{count}} day ago',
          daysAgo_plural: '{{count}} days ago'
        }
      },
      
      // Reports (same as French structure)
      reports: {
        status: {
          pending: 'Pending',
          in_progress: 'In Progress',
          received: 'Received',
          resolved: 'Resolved',
          rejected: 'Rejected',
          validated: 'Validated'
        },
        severity: {
          low: 'Low',
          medium: 'Medium',
          high: 'High',
          critical: 'Critical'
        },
        validations: 'validations',
        morePhotos: 'photos',
        assigned: 'Assigned',
        resolutionNotes: 'Resolution Notes',
        reportedOn: 'Reported on',
        statusLabel: 'Status',
        
        create: {
          title: 'Create Report',
          subtitle: 'Help your municipality solve problems',
          steps: {
            mode: 'Submission mode',
            municipality: 'Municipality',
            location: 'Location',
            category: 'Category',
            details: 'Details',
            photos: 'Photos'
          },
          selectMunicipality: 'Select Municipality',
          municipalityHint: 'Choose the municipality concerned by the issue',
          governorateLabel: 'Governorate',
          selectGovernoratePlaceholder: 'Choose a governorate',
          municipalityLabel: 'Municipality',
          selectMunicipalityPlaceholder: 'Choose a municipality',
          selectedMunicipalitySummary: 'Selected municipality',
          chooseModeTitle: 'How would you like to submit your report?',
          chooseModeHint: 'Submit anonymously or sign in to track progress from your dashboard.',
          accountModeHint: 'You will be redirected to the login page to continue with your account.',
          pinLocation: 'Pin Location',
          locationHint: 'Click on the map or use your current location',
          locationMunicipalitySummary: 'Selected municipality for this report',
          noLocationSelected: 'Select a point on the map to confirm the location.',
          locationSelected: 'Location selected',
          coordinates: 'Coordinates',
          useMyLocation: 'Use my location',
          gettingLocation: 'Getting your location...',
          locationDetected: 'Location detected',
          selectCategory: 'Select Category',
          categoryHint: 'Choose the category that best matches the issue',
          addDetails: 'Add Details',
          detailsHint: 'Describe the problem clearly and precisely',
          titleLabel: 'Report Title',
          titlePlaceholder: 'E.g: Pothole on Main Street',
          titleHint: 'A short and descriptive title',
          descriptionLabel: 'Description',
          descriptionPlaceholder: 'Describe the problem in detail...',
          descriptionHint: 'More details help solve the problem faster',
          addPhotos: 'Add Photos',
          photosHint: 'Photos help better understand the issue (optional)',
          dragDropPhotos: 'Drag and drop your photos here',
          or: 'or',
          selectPhotos: 'Select Photos',
          photoLimits: 'Maximum {{max}} photos (JPG, PNG, WebP - 5 MB max each)',
          submit: 'Submit Report',
          submitting: 'Submitting...',
          success: 'Report created successfully!',
          errors: {
            selectMunicipality: 'Please select a municipality',
            selectSubmissionMode: 'Please choose how you want to submit',
            selectLocation: 'Please pin the location on the map',
            selectCategory: 'Please select a category',
            enterTitle: 'Please enter a title',
            enterDescription: 'Please enter a description',
            titleTooShort: 'Title must contain at least 5 characters',
            descriptionTooShort: 'Description must contain at least 10 characters',
            tooManyPhotos: 'Maximum {{max}} photos allowed',
            geolocationNotSupported: 'Geolocation is not supported',
            geolocationFailed: 'Unable to get your location',
            loadMunicipalitiesFailed: 'Failed to load municipalities',
            loadCategoriesFailed: 'Failed to load categories',
            submitFailed: 'Failed to submit report',
            captchaRequired: 'Please validate the captcha before submitting.',
            captchaLoadFailed: 'Security check could not be loaded. Refresh the page.',
            captchaInvalidConfiguration: 'reCAPTCHA is misconfigured. Please verify the site key configuration.'
          }
        },
        
        myReports: {
          title: 'My Reports',
          subtitle: 'Track the status of your reports',
          newReport: 'New Report',
          searchPlaceholder: 'Search by title, category...',
          filters: {
            all: 'All Statuses',
            byDate: 'Sort by date'
          },
          noReports: 'No reports',
          noReportsHint: 'You haven\'t created any reports yet',
          createFirstReport: 'Create my first report',
          errors: {
            loadFailed: 'Failed to load reports'
          }
        },
        
        details: {
          editReport: 'Edit Report',
          description: 'Description',
          photos: 'Photos',
          location: 'Location',
          validatedBy: '{{count}} person validated this report',
          validatedBy_plural: '{{count}} people validated this report',
          communityConfirmed: 'This incident was confirmed by the community',
          resolutionNotes: 'Resolution Notes',
          resolvedOn: 'Resolved on',
          reportInfo: 'Report Information',
          reportId: 'Report ID',
          municipality: 'Municipality',
          category: 'Category',
          priority: 'Priority',
          assignedTo: 'Assigned To',
          worker: 'Worker',
          backToDashboard: 'Back to Dashboard',
          timeline: 'Timeline',
          addComment: 'Add Comment',
          errors: {
            loadFailed: 'Failed to load report'
          }
        },
        
        timeline: {
          created: 'Report created',
          validated: 'Community validated',
          assigned: 'Assigned to worker',
          inProgress: 'Work in progress',
          resolved: 'Problem resolved'
        }
      },
      photos: {
        original: 'Original photos',
        validation: 'Validation photos',
        resolution: 'Resolution photos'
      },
      
      // Citizen Dashboard
      citizen: {
        dashboard: 'Dashboard',
        welcome: 'Welcome to your dashboard',
        myReports: 'My reports',
        resolved: 'Resolved',
        pending: 'Pending',
        validated: 'Validated',
        inProgress: 'In progress',
        validations: 'Validations',
        newReport: 'New report',
        newReportDesc: 'Report a new issue',
        validateNearby: 'Comment nearby',
        validateNearbyDesc: 'Help comment on reports in your area',
        comments: 'Comments',
        viewHeatmap: 'View map',
        viewHeatmapDesc: 'Visualize all incidents on the map',
        recentReports: 'Recent reports',
        notifications: 'Notifications',
        noReports: 'No reports yet',
        createFirst: 'Create your first report',
        noNotifications: 'No notifications'
      },
      
      // Validation
      validation: {
        title: 'Validate Nearby Reports',
        subtitle: 'Help your community validate reports',
        distance: 'Distance',
        detectLocation: 'Detect my location',
        detectingLocation: 'Detecting location...',
        noReports: 'No nearby reports',
        noReportsHint: 'Great! No unvalidated reports in your area',
        validate: 'Comment to confirm incident',
        popupConfirm: 'Comment validation',
        proposeResolution: 'Comment on resolution',
        popupPropose: 'Comment resolution',
        proposeResolutionHint: 'Provide photos and a short comment describing the proposed resolution.',
        errors: {
          geolocationNotSupported: 'Geolocation not supported',
          locationFailed: 'Failed to detect location',
          loadFailed: 'Failed to load reports'
        }
      },
      
      // Heatmap
      heatmap: {
        title: 'Incident Map',
        viewPhotos: 'View photos',
        reset: 'Reset',
        filters: 'Filters',
        filtersTitle: 'Filter reports',
        status: 'Status',
        category: 'Category',
        severity: 'Severity',
        allStatuses: 'All statuses',
        allCategories: 'All categories',
        allSeverities: 'All severities',
        legend: 'Legend',
        totalReports: 'Total reports',
        visible: 'Visible',
        viewDetails: 'View details',
        errors: {
          loadFailed: 'Failed to load reports'
        }
      },
      
      // Mayor
      mayor: {
        dashboard: 'Mayor Dashboard',
        welcome: 'Welcome Mr./Mrs. Mayor',
        totalReports: 'Total reports',
        activeIncidents: 'Active incidents',
        resolvedThisMonth: 'Resolved this month',
        avgResolutionTime: 'Avg resolution time',
        aiSuggestions: 'AI Suggestions',
        recentReports: 'Recent reports',
        budget: 'Budget',
        quickActions: 'Quick actions',
        viewReports: 'View reports',
        manageDepartments: 'Manage departments',
        manageResources: 'Manage resources',
        analytics: 'Analytics',
        pendingApprovals: 'Pending approvals'
      },
      
      // Department Head
      deptHead: {
        dashboard: 'Department Head Dashboard',
        welcome: 'Welcome Department Head',
        assignedIncidents: 'Assigned incidents',
        assignedToMe: 'Assigned to me',
        inProgress: 'In progress',
        resolvedToday: 'Resolved today',
        activeWorkers: 'Active workers',
        workers: 'Workers',
        resources: 'Resources',
        quickActions: 'Quick actions',
        allReports: 'All reports',
        manageWorkers: 'Manage workers',
        manageResources: 'Manage resources',
        noIncidents: 'No incidents',
        assign: 'Assign',
        assignWorker: 'Assign worker',
        selectWorker: 'Select worker',
        priority: 'Priority',
        notes: 'Notes',
        notesPlaceholder: 'Add notes for worker...',
        assignmentSuccess: 'Assignment successful',
        errors: {
          loadFailed: 'Load failed',
          selectWorker: 'Please select a worker',
          assignFailed: 'Assignment failed'
        }
      },
      
      // Worker
      worker: {
        dashboard: 'Worker Dashboard',
        welcome: 'Welcome',
        assignedTasks: 'Assigned tasks',
        inProgress: 'In progress',
        completedToday: 'Completed today',
        myTasks: 'My tasks',
        assigned: 'Assigned',
        completed: 'Completed',
        noTasks: 'No tasks',
        location: 'Location',
        updateStatus: 'Update status',
        addNotes: 'Add notes...',
        completionPhotos: 'Completion photos',
        reportPhotos: 'Report photos',
        instructions: 'Instructions',
        updateSuccess: 'Update successful',
        errors: {
          loadFailed: 'Failed to load tasks',
          updateFailed: 'Update failed'
        }
      }
    }
  },
  
  ar: {
    translation: {
      nav: {
        report: 'الإبلاغ',
        login: 'تسجيل الدخول',
        signup: 'إنشاء حساب',
        official_login: 'دخول المسؤول',
        about: 'حول',
        statistics: 'الإحصائيات',
        dashboard: 'لوحة التحكم',
        myReports: 'بلاغاتي',
        newReport: 'بلاغ جديد',
        logout: 'تسجيل الخروج'
      },
      
      landing: {
        officials_space: 'المسؤولون البلديون',
        citizen_space: 'المواطنون',
        anonymous_reporting: 'الإبلاغ المجهول',
        hero_title: 'معًا من أجل بلدية أنظف، أكثر أمانًا، وأكثر مسؤولية',
        hero_subtitle: 'بلّغ عن المخالفات. تابع الإجراءات. حسّن مدينتك.',
        hero_description: 'تُمكّن Reporty المواطنين التونسيين من الإبلاغ بسهولة عن المشاكل الحضرية (النفايات، الطرقات، الإنارة، الإزعاج…) وتساعد البلديات على التدخل بفعالية.',
        btn_report: 'الإبلاغ عن حادث الآن',
        btn_signup: 'إنشاء حساب',
        btn_guest: 'متابعة كضيف',
        
        how_it_works: 'كيف تعمل المنصة',
        how_it_works_subtitle: 'لم يكن الإبلاغ عن المخالفات أسهل من أي وقت مضى',
        step1_title: 'التحديد',
        step1_desc: 'تحديد موقع الحادث بدقة على الخريطة التفاعلية (باستخدام GPS أو التحديد اليدوي)',
        step2_title: 'الإبلاغ',
        step2_desc: 'إضافة صورة، وصف واضح، واختيار الفئة (نفايات، طرقات، إنارة، إزعاج، إلخ)',
        step3_title: 'المتابعة',
        step3_desc: 'استلام إشعارات ومتابعة التقدم في الوقت الحقيقي (قيد المعالجة، تمت المعالجة، تم الحل)',
        
        features_title: 'الخصائص الرئيسية',
        feature1_title: 'الوقت الحقيقي',
        feature1_desc: 'إشعارات فورية عند كل تحديث',
        feature2_title: 'التحقق المجتمعي',
        feature2_desc: 'يقوم المواطنون بتأكيد البلاغات لزيادة الموثوقية',
        feature3_title: 'شفافية كاملة',
        feature3_desc: 'متابعة عامة للبلاغات والحلول',
        feature4_title: 'خريطة تفاعلية',
        feature4_desc: 'عرض المخالفات القريبة منك في الوقت الحقيقي',
        feature5_title: 'نظام المكافآت',
        feature5_desc: 'الحصول على نقاط مقابل كل مساهمة مفيدة',
        feature6_title: 'متوافق 100% مع جميع الأجهزة',
        feature6_desc: 'متاح على الهاتف الذكي، الجهاز اللوحي، والكمبيوتر',
        
        benefits_citizens: 'للمواطنين',
        benefits_citizens_subtitle: 'صوتك مهم. ومشاركتك تُحدث فرقًا.',
        benefit1: 'الإبلاغ عن مخالفة في أقل من دقيقتين',
        benefit2: 'متابعة تطور البلاغات بكل شفافية',
        benefit3: 'تحسين جودة الحياة في الحي',
        benefit4: 'دعم وتأكيد بلاغات المجتمع',
        benefit5: 'التعليق على التدخلات والحلول',
        benefit6: 'احترام كامل للخصوصية مع إمكانية الإبلاغ المجهول',
        
        benefits_municipalities: 'للبلديات',
        benefits_municipalities_subtitle: 'أداة ذكية لإدارة حضرية فعالة',
        municipal_benefit1: 'تجميع جميع بلاغات المواطنين في منصة واحدة',
        municipal_benefit2: 'تحليل ذكي (باستخدام الذكاء الاصطناعي) للمشاكل المتكررة',
        municipal_benefit3: 'متابعة الميزانية والعمليات في الوقت الحقيقي',
        municipal_benefit4: 'توزيع أفضل للفرق الميدانية',
        municipal_benefit5: 'لوحات تحكم تحليلية واضحة وقابلة للتنفيذ',
        municipal_benefit6: 'ترتيب تلقائي للأولويات حسب التأثير والاستعجال',
        
        stats_title: 'Reporty بالأرقام',
        stat_incidents: 'حوادث تم حلها',
        stat_citizens: 'مواطنون نشطون',
        stat_municipalities: 'بلديات شريكة',
        stat_resolution_time: 'متوسط مدة الحل',
        stat_days: 'أيام',
        stats_reports: 'حوادث تم حلها',
        stats_citizens: 'مواطنون نشطون',
        stats_municipalities: 'بلديات شريكة',
        stats_resolution: 'متوسط مدة الحل',
        stats_days: 'أيام',
        
        cta_title: 'هل أنت مستعد لتحسين بلديتك اليوم؟',
        cta_subtitle: 'كل بلاغ مهم. وكل إجراء يطوّر المدينة.',
        cta_start: 'ابدأ الآن',
        cta_button: 'ابدأ الآن',
        cta_learn: 'اعرف المزيد',
        
        footer_description: 'منصة تعاونية لتحسين بلدياتنا معًا.',
        footer_about: 'حول',
        footer_contact: 'اتصل بنا',
        footer_terms: 'الشروط',
        footer_privacy: 'الخصوصية',
        footer_official: 'للبلديات',
        footer_rights: 'جميع الحقوق محفوظة'
      },
      
      auth: {
        email: 'عنوان البريد الإلكتروني',
        password: 'كلمة المرور',
        confirm_password: 'تأكيد كلمة المرور',
        full_name: 'الاسم الكامل',
        municipality: 'البلدية',
        select_municipality: 'اختر البلدية',
        remember_me: 'تذكرني',
        forgot_password: 'نسيت كلمة المرور؟',
        no_account: 'ليس لديك حساب؟',
        have_account: 'هل لديك حساب؟',
        accept_terms: 'أوافق على شروط الاستخدام',
        
        login_title: 'تسجيل دخول المواطن',
        signup_title: 'إنشاء حساب مواطن',
        login_btn: 'تسجيل الدخول',
        signup_btn: 'إنشاء حسابي',
        
        official_login_title: 'تسجيل دخول المسؤول',
        official_email: 'البريد الإلكتروني المهني',
        official_login_btn: 'تسجيل دخول آمن',
        first_time: 'المرة الأولى؟',
        
        verification_sent: 'تم إرسال بريد التحقق',
        check_email: 'تحقق من صندوق بريدك',
        verification_success: 'تم التحقق من البريد الإلكتروني بنجاح!',
        access_dashboard: 'الوصول إلى لوحة التحكم',
        resend_email: 'إعادة إرسال البريد',
        
        password_requirements: 'يجب أن تحتوي كلمة المرور على 12 حرفًا على الأقل، حرف كبير، حرف صغير ورمز',
        
        error_invalid_credentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
        error_email_exists: 'هذا البريد الإلكتروني مستخدم بالفعل',
        error_weak_password: 'كلمة المرور ضعيفة جداً',
        code_label: 'رمز التفعيل',
        code_placeholder: 'أدخل الأرقام الستة',
        submit_code: 'تأكيد الرمز',
        code_instructions: 'أدخل الرمز المكوّن من 6 أرقام الذي وصل إلى بريدك الإلكتروني.',
        code_expiry_notice: 'هذا الرمز ينتهي صلاحيته خلال 15 دقيقة.',
        code_expires_at: 'ينتهي في {{time}}',
        code_attempts_left: 'المحاولات المتبقية: {{count}}',
        code_invalid: 'رمز التفعيل غير صالح.',
        code_expired: 'انتهت صلاحية الرمز. يرجى طلب رمز جديد.',
        resend_email_sent: 'تم إرسال رمز جديد.',
        resend_limit_reached: 'لقد وصلت إلى الحد الأقصى لطلبات إعادة الإرسال.',
        verification_context_missing: 'تعذر العثور على جلسة التحقق، يرجى إعادة التسجيل.'
      },
      
      common: {
        loading: 'جارٍ التحميل...',
        submit: 'إرسال',
        cancel: 'إلغاء',
        save: 'حفظ',
        delete: 'حذف',
        edit: 'تعديل',
        close: 'إغلاق',
        search: 'بحث',
        filter: 'تصفية',
        export: 'تصدير',
        print: 'طباعة',
        back: 'رجوع',
        next: 'التالي',
        previous: 'السابق',
        yes: 'نعم',
        no: 'لا',
        confirm: 'تأكيد',
        error: 'خطأ',
        success: 'نجاح',
        warning: 'تحذير',
        info: 'معلومات',
        unknown: 'غير معروف',
        time: {
          justNow: 'الآن',
          minutesAgo: 'منذ {{count}} دقيقة',
          minutesAgo_plural: 'منذ {{count}} دقائق',
          hoursAgo: 'منذ {{count}} ساعة',
          hoursAgo_plural: 'منذ {{count}} ساعات',
          daysAgo: 'منذ {{count}} يوم',
          daysAgo_plural: 'منذ {{count}} أيام'
        }
      },
      
      // Reports (Arabic translations)
      reports: {
        photos: 'الصور',
        status: {
          pending: 'قيد الانتظار',
          in_progress: 'قيد التنفيذ',
          received: 'تم الاستلام',
          resolved: 'تم الحل',
          rejected: 'مرفوض',
          validated: 'تم التحقق'
        },
        severity: {
          low: 'منخفض',
          medium: 'متوسط',
          high: 'عالٍ',
          critical: 'حرج'
        },
        validations: 'التحققات',
        morePhotos: 'صور',
        assigned: 'تم التعيين',
        resolutionNotes: 'ملاحظات الحل',
        reportedOn: 'تم الإبلاغ في',
        statusLabel: 'الحالة',
        
        create: {
          title: 'إنشاء بلاغ',
          subtitle: 'ساعد بلديتك على حل المشاكل',
          steps: {
            mode: 'طريقة الإرسال',
            municipality: 'البلدية',
            location: 'الموقع',
            category: 'الفئة',
            details: 'التفاصيل',
            photos: 'الصور'
          },
          selectMunicipality: 'اختر البلدية',
          municipalityHint: 'اختر البلدية المعنية بالمشكلة',
          governorateLabel: 'الولاية',
          selectGovernoratePlaceholder: 'اختر الولاية',
          municipalityLabel: 'البلدية',
          selectMunicipalityPlaceholder: 'اختر البلدية',
          selectedMunicipalitySummary: 'البلدية المختارة',
          chooseModeTitle: 'كيف تود إرسال البلاغ؟',
          chooseModeHint: 'أرسل البلاغ بشكل مجهول أو سجّل الدخول لتتبعه من لوحة التحكم.',
          accountModeHint: 'سيتم تحويلك إلى صفحة تسجيل الدخول للمتابعة بحسابك.',
          pinLocation: 'حدد الموقع',
          locationHint: 'انقر على الخريطة أو استخدم موقعك الحالي',
          locationMunicipalitySummary: 'البلدية المختارة لهذا البلاغ',
          noLocationSelected: 'يرجى اختيار نقطة على الخريطة لتأكيد الموقع.',
          locationSelected: 'تم تحديد الموقع',
          coordinates: 'الإحداثيات',
          useMyLocation: 'استخدم موقعي',
          gettingLocation: 'جارٍ تحديد موقعك...',
          locationDetected: 'تم تحديد الموقع',
          selectCategory: 'اختر الفئة',
          categoryHint: 'اختر الفئة الأنسب للمشكلة',
          addDetails: 'أضف التفاصيل',
          detailsHint: 'صف المشكلة بوضوح ودقة',
          titleLabel: 'عنوان البلاغ',
          titlePlaceholder: 'مثال: حفرة في الشارع الرئيسي',
          titleHint: 'عنوان قصير ووصفي',
          descriptionLabel: 'الوصف',
          descriptionPlaceholder: 'صف المشكلة بالتفصيل...',
          descriptionHint: 'المزيد من التفاصيل تساعد في حل المشكلة بشكل أسرع',
          addPhotos: 'أضف صوراً',
          photosHint: 'الصور تساعد على فهم المشكلة بشكل أفضل (اختياري)',
          dragDropPhotos: 'اسحب وأفلت صورك هنا',
          or: 'أو',
          selectPhotos: 'اختر الصور',
          photoLimits: 'الحد الأقصى {{max}} صور (JPG, PNG, WebP - 5 ميجابايت كحد أقصى لكل صورة)',
          submit: 'إرسال البلاغ',
          submitting: 'جارٍ الإرسال...',
          success: 'تم إنشاء البلاغ بنجاح!',
          errors: {
            selectMunicipality: 'الرجاء اختيار بلدية',
            selectSubmissionMode: 'يرجى اختيار طريقة الإرسال',
            selectLocation: 'الرجاء تحديد الموقع على الخريطة',
            selectCategory: 'الرجاء اختيار فئة',
            enterTitle: 'الرجاء إدخال عنوان',
            enterDescription: 'الرجاء إدخال وصف',
            titleTooShort: 'يجب أن يحتوي العنوان على 5 أحرف على الأقل',
            descriptionTooShort: 'يجب أن يحتوي الوصف على 10 أحرف على الأقل',
            tooManyPhotos: 'الحد الأقصى {{max}} صور مسموح به',
            geolocationNotSupported: 'تحديد الموقع الجغرافي غير مدعوم',
            geolocationFailed: 'تعذر تحديد موقعك',
            loadMunicipalitiesFailed: 'فشل تحميل البلديات',
            loadCategoriesFailed: 'فشل تحميل الفئات',
            submitFailed: 'فشل إرسال البلاغ',
            captchaRequired: 'يرجى التحقق من captcha قبل الإرسال.',
            captchaLoadFailed: 'تعذر تحميل التحقق الأمني. يرجى تحديث الصفحة.',
            captchaInvalidConfiguration: 'إعداد reCAPTCHA غير صحيح. يرجى التحقق من مفتاح الموقع.'
          }
        },
        
        myReports: {
          title: 'بلاغاتي',
          subtitle: 'تتبع حالة بلاغاتك',
          newReport: 'بلاغ جديد',
          searchPlaceholder: 'البحث حسب العنوان، الفئة...',
          filters: {
            all: 'جميع الحالات',
            byDate: 'الترتيب حسب التاريخ'
          },
          noReports: 'لا توجد بلاغات',
          noReportsHint: 'لم تقم بإنشاء أي بلاغ بعد',
          createFirstReport: 'إنشاء أول بلاغ لي',
          errors: {
            loadFailed: 'فشل تحميل البلاغات'
          }
        },
        
        details: {
          editReport: 'تعديل البلاغ',
          description: 'الوصف',
          photos: 'الصور',
          location: 'الموقع',
          validatedBy: 'تم التحقق من هذا البلاغ من قبل {{count}} شخص',
          validatedBy_plural: 'تم التحقق من هذا البلاغ من قبل {{count}} أشخاص',
          communityConfirmed: 'تم تأكيد هذا الحادث من قبل المجتمع',
          resolutionNotes: 'ملاحظات الحل',
          resolvedOn: 'تم الحل في',
          reportInfo: 'معلومات البلاغ',
          reportId: 'رقم البلاغ',
          municipality: 'البلدية',
          category: 'الفئة',
          priority: 'الأولوية',
          assignedTo: 'تم التعيين إلى',
          worker: 'عامل',
          backToDashboard: 'العودة إلى لوحة التحكم',
          timeline: 'الجدول الزمني',
          addComment: 'أضف تعليق',
          errors: {
            loadFailed: 'فشل تحميل البلاغ'
          }
        },
        
        timeline: {
          created: 'تم إنشاء البلاغ',
          validated: 'تم التحقق من المجتمع',
          assigned: 'تم التعيين للعامل',
          inProgress: 'العمل قيد التنفيذ',
          resolved: 'تم حل المشكلة'
        }
      },
      
      // Citizen Dashboard
      citizen: {
        dashboard: 'لوحة التحكم',
        welcome: 'مرحباً بك في لوحة التحكم',
        myReports: 'بلاغاتي',
        resolved: 'تم الحل',
        pending: 'قيد الانتظار',
        validated: 'تم التحقق',
        inProgress: 'قيد التنفيذ',
        validations: 'تحققات',
        newReport: 'بلاغ جديد',
        newReportDesc: 'قم بالإبلاغ عن مشكلة جديدة',
        validateNearby: 'التعليق بالقرب منك',
        validateNearbyDesc: 'ساعد في التعليق على البلاغات بالقرب منك',
        comments: 'تعليقات',
        viewHeatmap: 'عرض الخريطة الحرارية',
        viewHeatmapDesc: 'شاهد جميع البلاغات على الخريطة',
        recentReports: 'البلاغات الأخيرة',
        notifications: 'الإشعارات',
        noReports: 'لا توجد بلاغات حتى الآن',
        createFirst: 'إنشاء بلاغك الأول',
        noNotifications: 'لا توجد إشعارات'
      },
      
      // Validation
      validation: {
        title: 'التحقق من البلاغات القريبة',
        subtitle: 'ساعد مجتمعك في التحقق من البلاغات',
        distance: 'المسافة',
        detectLocation: 'تحديد موقعي',
        detectingLocation: 'جار تحديد الموقع...',
        noReports: 'لا توجد بلاغات قريبة',
        noReportsHint: 'رائع! لا توجد بلاغات غير محققة في منطقتك',
        validate: 'التعليق لتأكيد الحادث',
        proposeResolution: 'التعليق على حل',
        proposeResolutionHint: 'قدّم صورًا وتعليقًا يصف الحل المقترح.',
        errors: {
          geolocationNotSupported: 'الموقع الجغرافي غير مدعوم',
          locationFailed: 'فشل تحديد الموقع',
          loadFailed: 'فشل تحميل البلاغات'
        }
      },
      
      // Heatmap
      heatmap: {
        title: 'خريطة البلاغات',
        reset: 'إعادة التعيين',
        filters: 'الفلاتر',
        filtersTitle: 'تصفية البلاغات',
        status: 'الحالة',
        category: 'الفئة',
        severity: 'الخطورة',
        allStatuses: 'جميع الحالات',
        allCategories: 'جميع الفئات',
        allSeverities: 'جميع المستويات',
        legend: 'المفتاح',
        totalReports: 'إجمالي البلاغات',
        visible: 'المرئية',
        viewDetails: 'عرض التفاصيل',
        errors: {
          loadFailed: 'فشل تحميل البلاغات'
        }
      },
      
      // Mayor
      mayor: {
        dashboard: 'لوحة تحكم العمدة',
        welcome: 'مرحباً بك يا سيادة العمدة',
        totalReports: 'إجمالي البلاغات',
        activeIncidents: 'الحوادث النشطة',
        resolvedThisMonth: 'تم الحل هذا الشهر',
        avgResolutionTime: 'متوسط وقت الحل',
        aiSuggestions: 'اقتراحات الذكاء الاصطناعي',
        recentReports: 'البلاغات الأخيرة',
        budget: 'الميزانية',
        quickActions: 'إجراءات سريعة',
        viewReports: 'عرض البلاغات',
        manageDepartments: 'إدارة الأقسام',
        manageResources: 'إدارة الموارد',
        analytics: 'التحليلات',
        pendingApprovals: 'الموافقات المعلقة'
      },
      
      // Department Head
      deptHead: {
        dashboard: 'لوحة رئيس القسم',
        welcome: 'مرحباً بك رئيس القسم',
        assignedIncidents: 'الحوادث المخصصة',
        assignedToMe: 'المخصصة لي',
        inProgress: 'قيد التنفيذ',
        resolvedToday: 'تم حلها اليوم',
        activeWorkers: 'العمال النشطون',
        workers: 'العمال',
        resources: 'الموارد',
        quickActions: 'إجراءات سريعة',
        allReports: 'جميع البلاغات',
        manageWorkers: 'إدارة العمال',
        manageResources: 'إدارة الموارد',
        noIncidents: 'لا توجد حوادث',
        assign: 'تعيين',
        assignWorker: 'تعيين عامل',
        selectWorker: 'اختر عامل',
        priority: 'الأولوية',
        notes: 'ملاحظات',
        notesPlaceholder: 'أضف ملاحظات للعامل...',
        assignmentSuccess: 'تم التعيين بنجاح',
        errors: {
          loadFailed: 'فشل التحميل',
          selectWorker: 'يرجى اختيار عامل',
          assignFailed: 'فشل التعيين'
        }
      },
      
      // Worker
      worker: {
        dashboard: 'لوحة العامل',
        welcome: 'مرحباً بك',
        assignedTasks: 'المهام المخصصة',
        inProgress: 'قيد التنفيذ',
        completedToday: 'مكتملة اليوم',
        myTasks: 'مهامي',
        assigned: 'مخصصة',
        completed: 'مكتملة',
        noTasks: 'لا توجد مهام',
        location: 'الموقع',
        updateStatus: 'تحديث الحالة',
        addNotes: 'أضف ملاحظات...',
        completionPhotos: 'صور الإنجاز',
        reportPhotos: 'صور البلاغ',
        instructions: 'التعليمات',
        updateSuccess: 'تم التحديث بنجاح',
        errors: {
          loadFailed: 'فشل تحميل المهام',
          updateFailed: 'فشل التحديث'
        }          }
    }
  }
};