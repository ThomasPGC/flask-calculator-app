// On attend que tout le HTML soit chargé.
document.addEventListener('DOMContentLoaded', function() {

    // --- SECTION ADDITION (Ton code existant) ---
    const champ1 = document.getElementById('nombre1');
    const champ2 = document.getElementById('nombre2');
    const boutonCalculer = document.getElementById('boutonCalculer');
    const spanResultat = document.getElementById('resultat');
    const btnPdf = document.getElementById('btn-pdf');
    
    let lastCalculation = null;

    boutonCalculer.addEventListener('click', function() {
        const nombre1 = parseFloat(champ1.value);
        const nombre2 = parseFloat(champ2.value);
        
        // Vérification pour s'assurer que les entrées sont valides
        if (isNaN(nombre1) || isNaN(nombre2)) {
            spanResultat.textContent = "Erreur : entrées non valides";
            btnPdf.style.display = 'none'; // Cacher le bouton s'il y a une erreur
            lastCalculation = null; // Réinitialiser
            return; 
        }
        
        const somme = nombre1 + nombre2;

        if (isNaN(somme)) {
            spanResultat.textContent = "Erreur";
        } else {
            spanResultat.textContent = somme.toFixed(4);
        }
        
        
          // Stocker les détails du calcul
    lastCalculation = {
        input1: nombre1,
        input2: nombre2,
        result: somme.toFixed(4)
    };
    
    // Afficher le bouton PDF
    btnPdf.style.display = 'inline-block';
    
    });
    
  


// Ajoutez ce NOUVEL événement pour le bouton PDF
    btnPdf.addEventListener('click', function() {
        if (!lastCalculation) {
            alert("Veuillez d'abord effectuer un calcul.");
            return;
        }

        // Utiliser fetch pour envoyer les données au serveur et obtenir un PDF
        fetch('/generate-pdf', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
           // credentials: 'include', // Important pour envoyer le cookie de session !
            body: JSON.stringify(lastCalculation) // Envoie {input1: ..., input2: ..., result: ...}
        })
        .then(response => {
            if (!response.ok) {
                // Gérer les erreurs (ex: si l'utilisateur n'est pas connecté)
                throw new Error('Échec de la génération du PDF. Code: ' + response.status);
            }
            // blob() est utilisé pour gérer les fichiers/données binaires
            return response.blob(); 
        })
        .then(blob => {
            // Créer une URL "objet" pour le fichier binaire (le PDF)
            const url = window.URL.createObjectURL(blob);
            
            // Créer un lien temporaire pour déclencher le téléchargement
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = 'resultat_calcul.pdf'; // Nom du fichier
            document.body.appendChild(a);
            a.click(); // Simuler un clic sur le lien
            
            // Nettoyer
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        })
        .catch(error => {
            console.error('Erreur lors de la génération du PDF:', error);
            alert("Une erreur est survenue lors de la création du PDF.");
        });
    });


    // --- NOUVELLE SECTION : SOUSTRACTION (On ajoute la logique) ---
    
    // On attrape les éléments de la soustraction
    const champ3 = document.getElementById('nombre3');
    const champ4 = document.getElementById('nombre4');
    const boutonSoustraire = document.getElementById('boutonSoustraire');
    const spanResultatSoustraction = document.getElementById('resultatSoustraction');

    // On écoute le clic sur le bouton "=" de la soustraction
    boutonSoustraire.addEventListener('click', function() {
        const nombreA = parseFloat(champ3.value);
        const nombreB = parseFloat(champ4.value);
        
        const difference = nombreA - nombreB;

        if (isNaN(difference)) {
            spanResultatSoustraction.textContent = "Erreur";
        } else {
            spanResultatSoustraction.textContent = difference.toFixed(4);
        }
    });


// --- NOUVELLE SECTION : AUTHENTIFICATION (VRAIE DB) ---

    // --- 1. On attrape TOUS les nouveaux éléments ---
    const boutonLogout = document.getElementById('boutonLogout');
    const loginOverlay = document.getElementById('login-form-overlay');
    
    // Éléments du formulaire
    const boutonLogin = document.getElementById('boutonLogin');
    const boutonRegister = document.getElementById('boutonRegister');
    const emailInput = document.getElementById('auth-email');
    const passwordInput = document.getElementById('auth-password');
    const authMessage = document.getElementById('auth-message');
    
    // Le verrou "visuel" de la soustraction (le premier qu'on avait fait)
    const verrouVisuel = document.querySelector('.verrou-overlay');
    
    // --- 2. La fonction qui met à jour l'affichage ---
    function mettreAJourAffichage(estConnecte) {
        if (estConnecte === true) {
            // -- CONNECTÉ --
            loginOverlay.style.display = 'none'; // Cache le formulaire de login
            verrouVisuel.style.display = 'none'; // Cache le voile gris
            boutonLogout.style.display = 'block'; // Montre le bouton "Se déconnecter"
        } else {
            // -- DÉCONNECTÉ --
            loginOverlay.style.display = 'flex'; // Montre le formulaire de login
            verrouVisuel.style.display = 'flex'; // Montre le voile gris
            boutonLogout.style.display = 'none'; // Cache le bouton "Se déconnecter"
        }
    }

    // Affiche un message (erreur ou succès) dans le formulaire
    function setAuthMessage(message, isSuccess = false) {
        authMessage.textContent = message;
        if (isSuccess) {
            authMessage.classList.add('success');
        } else {
            authMessage.classList.remove('success');
        }
    }

    // --- 3. On branche les écouteurs d'événements ---

    // -- Bouton "S'INSCRIRE" --
    boutonRegister.addEventListener('click', function() {
        const email = emailInput.value;
        const password = passwordInput.value;
        if (!email || !password) {
            setAuthMessage("Veuillez remplir les deux champs.");
            return;
        }

        fetch('/register', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email, password: password })
        })
        .then(response => response.json())
        .then(data => {
            if (data.status === 'success') {
                setAuthMessage("Compte créé ! Vous pouvez vous connecter.", true);
            } else {
                setAuthMessage(data.message); // Affiche "Cet email est déjà utilisé"
            }
        });
    });

    // -- Bouton "SE CONNECTER" --
    boutonLogin.addEventListener('click', function() {
        const email = emailInput.value;
        const password = passwordInput.value;
        if (!email || !password) {
            setAuthMessage("Veuillez remplir les deux champs.");
            return;
        }

        fetch('/login', {
            method: 'POST',
            //credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email, password: password })
        })
        .then(response => response.json())
        .then(data => {
            if (data.status === 'success') {
                setAuthMessage(""); // On vide le message
                mettreAJourAffichage(true); // On met à jour l'UI
            } else {
                setAuthMessage(data.message); // Affiche "Email ou mot de passe incorrect"
            }
        });
    });

    // -- Bouton "SE DÉCONNECTER" (celui en haut) --
    boutonLogout.addEventListener('click', function() {
        fetch('/logout')
        .then(response => response.json())
        .then(data => {
            mettreAJourAffichage(false); // On met à jour l'UI
        });
    });


    // --- 4. AU CHARGEMENT DE LA PAGE : On vérifie le statut ---
    fetch('/check_status')
        .then(response => response.json())
        .then(data => {
            mettreAJourAffichage(data.logged_in);
        })
        .catch(error => {
            console.error('Erreur de connexion au back-end:', error);
            mettreAJourAffichage(false); 
        });

}); // Fin du DOMContentLoaded
