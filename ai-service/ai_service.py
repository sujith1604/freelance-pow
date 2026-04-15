from flask import Flask, request, jsonify
from sentence_transformers import SentenceTransformer, util

app = Flask(__name__)

MODEL_NAME = "all-MiniLM-L6-v2"
model = None
model_load_error = None


def get_model():
    global model, model_load_error

    if model is not None:
        return model

    if model_load_error is not None:
        raise RuntimeError(model_load_error)

    try:
        model = SentenceTransformer(MODEL_NAME)
        return model
    except Exception as exc:
        model_load_error = (
            f"Unable to load model '{MODEL_NAME}'. "
            f"Download it first or check internet access. Details: {exc}"
        )
        raise RuntimeError(model_load_error) from exc

@app.route('/compare', methods=['POST'])
def compare():
    try:
        current_model = get_model()
    except RuntimeError as exc:
        return jsonify({"error": str(exc)}), 503

    data = request.json

    text1 = data.get('text1')
    text2 = data.get('text2')

    if not text1 or not text2:
        return jsonify({"error": "Missing text"}), 400

    # Convert to embeddings
    emb1 = current_model.encode(text1, convert_to_tensor=True)
    emb2 = current_model.encode(text2, convert_to_tensor=True)

    # Calculate similarity
    similarity = util.cos_sim(emb1, emb2).item()

    return jsonify({
        "similarity": similarity
    })

@app.route('/job-detect', methods=['POST'])
def job_detect():
    data = request.json
    text = (data.get('text') or "").lower()

    # Simple AI + keyword hybrid logic
    if "video" in text or "edit" in text:
        return jsonify({"jobTitle": "Video Editor"})
    elif "design" in text or "logo" in text or "ui" in text:
        return jsonify({"jobTitle": "Designer"})
    elif "write" in text or "blog" in text or "article" in text:
        return jsonify({"jobTitle": "Writer"})
    elif "code" in text or "mern" in text or "website" in text or "app" in text:
        return jsonify({"jobTitle": "Developer"})

    return jsonify({"jobTitle": "Freelancer"})

@app.route('/search-users', methods=['POST'])
def search_users():
    try:
        current_model = get_model()
    except RuntimeError as exc:
        return jsonify({"error": str(exc)}), 503

    data = request.json
    query = data.get('query')
    users = data.get('users', [])

    if not query:
        return jsonify({"error": "Missing query"}), 400

    query_embedding = current_model.encode(query, convert_to_tensor=True)

    results = []

    for user in users:
        text = f"{user.get('name', '')} {user.get('jobTitle', '')}"

        user_embedding = current_model.encode(text, convert_to_tensor=True)

        similarity = util.cos_sim(query_embedding, user_embedding).item()

        user['similarity'] = similarity
        results.append(user)

    # 🔥 Sort by best match
    results = sorted(results, key=lambda x: x['similarity'], reverse=True)

    return jsonify(results)

if __name__ == "__main__":
    app.run(port=5001)
