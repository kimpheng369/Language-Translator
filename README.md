# AuraTranslate

AuraTranslate is a Flask-based web translator with a polished glassmorphism interface. It uses the Deep Translator Google translator backend and provides a simple UI for translating text between languages.

## Features

- Translate text from one language to another
- Auto-detect source language
- Copy and speak translation outputs
- Dark/light theme toggle
- Translation history UI

## Requirements

- Python 3.9+
- Internet access for translation requests

## Setup

1. Open a terminal in the project folder.
2. Create and activate a virtual environment:

   ```bash
   python -m venv venv
   venv\Scripts\activate
   ```

3. Install the dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Start the app:

   ```bash
   python app.py
   ```

5. Open your browser at:

   ```text
   http://127.0.0.1:5000
   ```

## Notes

- The app uses the Google translation service through Deep Translator, so it needs an active internet connection.
- You can change the port by setting the PORT environment variable, for example:

  ```bash
  $env:PORT="8000"
  python app.py
  ```

## License

This project is licensed under the MIT License.
