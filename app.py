import sqlite3 # La base de données intégrée à Python
from flask import Flask, session, jsonify, request # "request" est nouveau, pour lire les données du JS
from flask import request, make_response, render_template
from weasyprint import HTML
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash # Outils de hachage de mot de passe

# --- Configuration de l'App ---
app = Flask(__name__)
CORS(app)
app.secret_key = 'commentEstVotreBl@nquette?'
DATABASE = 'users.db' # Le nom de notre base de données


# --- Gestion de la Base de Données ---

def get_db():
    """Crée une connexion à la base de données."""
    db = sqlite3.connect(DATABASE)
    # Permet d'accéder aux résultats par nom de colonne
    db.row_factory = sqlite3.Row 
    return db

def init_db():
    """Crée la table 'users' si elle n'existe pas."""
    with app.app_context():
        db = get_db()
        with open('schema.sql', 'r') as f:
            db.executescript(f.read())
        db.commit()

# On crée une commande "flask init-db" pour initialiser la DB
@app.cli.command('init-db')
def init_db_command():
    """Commande pour initialiser la base de données."""
    init_db()
    print('Base de données initialisée.')

@app.route("/")
def index():
    # Flask va automatiquement chercher "index.html" dans le dossier "templates"
    return render_template("index.html")
    
    
# --- Routes d'Authentification (Mises à jour) ---

@app.route("/register", methods=['POST'])
def register():
    """Enregistre un nouvel utilisateur."""
    # 1. On récupère le JSON envoyé par le fetch
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'status': 'error', 'message': 'Email et mot de passe requis'}), 400

    # 2. On HACHE le mot de passe. NE JAMAIS STOCKER EN CLAIR !
    password_hash = generate_password_hash(password)

    try:
        db = get_db()
        # 3. On insère l'utilisateur
        db.execute(
            "INSERT INTO users (email, password_hash) VALUES (?, ?)",
            (email, password_hash)
        )
        db.commit()
    except sqlite3.IntegrityError:
        # L'email est "UNIQUE", donc si on essaie de le réinsérer, ça plante.
        return jsonify({'status': 'error', 'message': 'Cet email est déjà utilisé'}), 409
    finally:
        db.close()

    return jsonify({'status': 'success', 'message': 'Utilisateur créé !'}), 201


@app.route("/login", methods=['POST'])
def login():
    """Connecte un utilisateur existant."""
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'status': 'error', 'message': 'Email et mot de passe requis'}), 400

    # 1. On cherche l'utilisateur dans la DB
    db = get_db()
    user = db.execute(
        "SELECT * FROM users WHERE email = ?", (email,)
    ).fetchone() # fetchone() récupère la première ligne
    db.close()

    if user is None:
        # Utilisateur inconnu
        return jsonify({'status': 'error', 'message': 'Email ou mot de passe incorrect'}), 401
    
    # 2. On compare le mot de passe haché de la DB avec celui fourni
    if not check_password_hash(user['password_hash'], password):
        # Mot de passe incorrect
        return jsonify({'status': 'error', 'message': 'Email ou mot de passe incorrect'}), 401

    # 3. C'EST BON ! L'utilisateur est authentifié.
    # On stocke son ID (et non son email) dans la session
    session.clear() # On nettoie l'ancienne session
    session['user_id'] = user['id'] # C'est ça, "être connecté"
    
    return jsonify({'status': 'success', 'logged_in': True})


@app.route("/logout")
def logout():
    session.pop('user_id', None)
    return jsonify({'status': 'success', 'logged_in': False})


@app.route("/check_status")
def check_status():
    if 'user_id' in session:
        return jsonify({'logged_in': True})
    else:
        return jsonify({'logged_in': False})
        
@app.route("/generate-pdf", methods=['POST'])
def generate_pdf():
    """
    Génère un PDF à partir des données de calcul envoyées.
    Le JS enverra : { 'input1': 5, 'input2': 10, 'result': 15 }
    """
    
    # 1. Vérifier si l'utilisateur est connecté (sécurité)
    if 'user_id' not in session:
        return jsonify({'error': 'Non autorisé'}), 401

    # 2. Obtenir les données envoyées par le JavaScript
    data = request.get_json()
    nombre1 = data.get('input1')
    nombre2 = data.get('input2')
    resultat = data.get('result')

    # 3. Créer le contenu HTML pour notre PDF
    html_string = f"""
    <html>
      <head>
        <style>
          body {{ font-family: sans-serif; text-align: center; }}
          h1 {{ color: #007BFF; }}
          .result {{ font-size: 24px; font-weight: bold; margin-top: 20px; }}
        </style>
      </head>
      <body>
        <h1>Rapport de Calcul</h1>
        <p>Premier nombre : {nombre1}</p>
        <p>Deuxième nombre : {nombre2}</p>
        <div class="result">Résultat : {resultat}</div>
      </body>
    </html>
    """

    # 4. Générer le PDF en mémoire
    pdf = HTML(string=html_string).write_pdf()

    # 5. Créer et envoyer la réponse PDF
    response = make_response(pdf)
    response.headers['Content-Type'] = 'application/pdf'
    # 'attachment' force le téléchargement du fichier
    response.headers['Content-Disposition'] = 'attachment; filename=resultat_calcul.pdf'
    
    return response
    

