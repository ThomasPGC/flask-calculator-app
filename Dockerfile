# 1. Image de base
# On utilise une image "slim" pour qu'elle soit plus légère.
# bullseye est le nom de la version Debian (stable) sur laquelle elle est basée.
FROM python:3.12-slim-bullseye

# 2. Définir le répertoire de travail
# C'est là que notre code vivra à l'intérieur du conteneur.
WORKDIR /app

# 3. Mettre à jour les paquets Linux et installer les dépendances pour WeasyPrint
# C'est l'équivalent de ce que vous avez fait avec MSYS2 sur Windows.
# On installe les bibliothèques nécessaires pour Pango, Cairo, etc.
RUN apt-get update && apt-get install -y \
    libffi-dev \
    libpango-1.0-0 \
    libpango1.0-dev \
    libcairo2 \
    libgdk-pixbuf2.0-0 \
    --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# 4. Copier les fichiers nécessaires
# D'abord, on copie uniquement le fichier requirements pour optimiser le cache Docker.
COPY requirements.txt .

# 5. Installer les dépendances Python
# On utilise --no-cache-dir pour garder l'image légère.
RUN pip install --no-cache-dir -r requirements.txt

# 6. Copier tout le reste de notre code
# (app.py, schema.sql, le dossier static/, le dossier templates/, etc.)
COPY . .

# 7. Initialiser la base de données
# Ceci s'exécute UNE SEULE FOIS lors de la construction de l'image.
RUN flask --app app init-db

# 8. Exposer le port
# On indique à Docker que l'application écoutera sur le port 8000.
# (Note : On utilise 8000 ici, pas 5000, car c'est une convention courante.
# On utilisera Gunicorn pour lancer le serveur sur ce port).
EXPOSE 8000

# 9. Commande pour lancer l'application
# On utilise Gunicorn, un serveur web de production (plus robuste que flask run).
# Il écoute sur toutes les interfaces (0.0.0.0) sur le port 8000, avec 2 "workers" (processus).
# "app:app" signifie "dans le fichier app.py, trouve la variable nommée app".
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "app:app"]
