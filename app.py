import os
from flask import Flask, render_template, request, jsonify
from deep_translator import GoogleTranslator

app = Flask(__name__, template_folder='templates', static_folder='static')

# Cache for supported languages to avoid redundant network calls
SUPPORTED_LANGUAGES = None

def get_languages():
    """Retrieve and format supported languages."""
    global SUPPORTED_LANGUAGES
    if SUPPORTED_LANGUAGES is None:
        try:
            # deep-translator returns languages dict: {language_name: language_code}
            langs_dict = GoogleTranslator().get_supported_languages(as_dict=True)
            # Normalize names to title case for cleaner UI presentation
            SUPPORTED_LANGUAGES = {name.title(): code for name, code in langs_dict.items()}
        except Exception as e:
            # Fallback list if network request fails during initialization
            return {
                "English": "en",
                "Spanish": "es",
                "French": "fr",
                "German": "de",
                "Italian": "it",
                "Turkish": "tr",
                "Chinese (Simplified)": "zh-CN",
                "Japanese": "ja",
                "Russian": "ru",
                "Portuguese": "pt",
                "Arabic": "ar",
                "Khmer": "km"
            }
    return SUPPORTED_LANGUAGES

@app.route('/')
def index():
    """Render the main translator website."""
    return render_template('index.html')

@app.route('/api/languages', methods=['GET'])
def api_languages():
    """Get the supported languages list."""
    try:
        langs = get_languages()
        return jsonify({"success": True, "languages": langs})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/translate', methods=['POST'])
def api_translate():
    """Translate text based on parameters in request body."""
    try:
        data = request.get_json() or {}
        text = data.get('text', '').strip()
        source_lang = data.get('source_lang', 'auto')
        target_lang = data.get('target_lang', 'en')

        if not text:
            return jsonify({"success": False, "error": "Text to translate is required"}), 400

        # Run translation via GoogleTranslator
        translator = GoogleTranslator(source=source_lang, target=target_lang)
        translated_text = translator.translate(text)

        return jsonify({
            "success": True,
            "translated_text": translated_text,
            "source_lang": source_lang,
            "target_lang": target_lang
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

if __name__ == '__main__':
    # Start the local development server
    port = int(os.environ.get('PORT', 5000))
    print(f"Starting server on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=True)
