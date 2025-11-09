from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
import numpy as np
from PIL import Image
import io
import os
import logging

# ตั้งค่า logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)  # อนุญาตให้ frontend เรียกใช้ API

# กำหนดชื่อคลาสตามโมเดลของคุณ
CLASS_NAMES = [
    'ALGAL_LEAF_SPOT',
    'ALLOCARIDARA_ATTACK', 
    'HEALTHY_LEAF',
    'LEAF_BLIGHT',
    'PHOMOPSIS_LEAF_SPOT'
]

# ตัวแปรสำหรับเก็บโมเดล
model = None

def load_model(model_path):
    """โหลดโมเดล .h5"""
    global model
    try:
        model = tf.keras.models.load_model(model_path)
        logger.info(f"Model loaded successfully from {model_path}")
        logger.info(f"Model input shape: {model.input_shape}")
        logger.info(f"Model output shape: {model.output_shape}")
        return True
    except Exception as e:
        logger.error(f"Error loading model: {str(e)}")
        return False

def preprocess_image(image, target_size=(224, 224)):
    """ประมวลผลภาพก่อนส่งเข้าโมเดล"""
    try:
        # แปลงเป็น RGB ถ้าเป็น RGBA
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # ปรับขนาดภาพ
        image = image.resize(target_size)
        
        # แปลงเป็น numpy array
        img_array = np.array(image)
        
        # Normalize pixel values (0-1)
        img_array = img_array.astype(np.float32) / 255.0
        
        # เพิ่มมิติ batch
        img_array = np.expand_dims(img_array, axis=0)
        
        return img_array
    except Exception as e:
        logger.error(f"Error preprocessing image: {str(e)}")
        return None

def predict_disease(image_array):
    """ทำนายโรคจากภาพ"""
    try:
        if model is None:
            return None, "Model not loaded"
        
        # ทำนาย
        predictions = model.predict(image_array)
        
        # หาคลาสที่มีความน่าจะเป็นสูงสุด
        predicted_class_index = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class_index])
        predicted_class = CLASS_NAMES[predicted_class_index]
        
        # สร้าง dictionary ของความน่าจะเป็นทั้งหมด
        probabilities = {}
        for i, class_name in enumerate(CLASS_NAMES):
            probabilities[class_name] = float(predictions[0][i])
        
        return {
            'predicted_class': predicted_class,
            'confidence': confidence,
            'probabilities': probabilities
        }, None
        
    except Exception as e:
        logger.error(f"Error during prediction: {str(e)}")
        return None, str(e)

@app.route('/health', methods=['GET'])
def health_check():
    """ตรวจสอบสถานะของ API"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': model is not None,
        'classes': CLASS_NAMES
    })

@app.route('/predict', methods=['POST'])
def predict():
    """API endpoint สำหรับทำนายโรค"""
    try:
        # ตรวจสอบว่ามีไฟล์ภาพหรือไม่
        if 'image' not in request.files:
            return jsonify({'error': 'No image file provided'}), 400
        
        file = request.files['image']
        if file.filename == '':
            return jsonify({'error': 'No image file selected'}), 400
        
        # ตรวจสอบว่าโมเดลโหลดแล้วหรือไม่
        if model is None:
            return jsonify({'error': 'Model not loaded'}), 500
        
        # อ่านและประมวลผลภาพ
        try:
            image = Image.open(io.BytesIO(file.read()))
            logger.info(f"Image received: {image.size}, mode: {image.mode}")
        except Exception as e:
            return jsonify({'error': f'Invalid image file: {str(e)}'}), 400
        
        # ประมวลผลภาพ
        processed_image = preprocess_image(image)
        if processed_image is None:
            return jsonify({'error': 'Failed to preprocess image'}), 500
        
        # ทำนาย
        result, error = predict_disease(processed_image)
        if error:
            return jsonify({'error': f'Prediction failed: {error}'}), 500
        
        # กำหนดระดับความรุนแรง
        severity = 'ปกติ'
        if result['predicted_class'] != 'HEALTHY_LEAF':
            if result['confidence'] >= 0.9:
                severity = 'รุนแรง'
            elif result['confidence'] >= 0.75:
                severity = 'ปานกลาง'
            else:
                severity = 'เล็กน้อย'
        
        # ส่งผลลัพธ์
        response = {
            'disease': result['predicted_class'],
            'confidence': round(result['confidence'] * 100, 2),
            'severity': severity,
            'probabilities': {k: round(v * 100, 2) for k, v in result['probabilities'].items()},
            'status': 'success'
        }
        
        logger.info(f"Prediction result: {response}")
        return jsonify(response)
        
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}")
        return jsonify({'error': f'Internal server error: {str(e)}'}), 500

@app.route('/model/info', methods=['GET'])
def model_info():
    """ข้อมูลเกี่ยวกับโมเดล"""
    if model is None:
        return jsonify({'error': 'Model not loaded'}), 500
    
    return jsonify({
        'input_shape': model.input_shape,
        'output_shape': model.output_shape,
        'classes': CLASS_NAMES,
        'total_params': model.count_params()
    })

if __name__ == '__main__':
    # กำหนดพาธของโมเดล
    MODEL_PATH = 'your_model_name.h5'  # เปลี่ยนเป็นชื่อไฟล์จริง
    
    # โหลดโมเดล
    if os.path.exists(MODEL_PATH):
        if load_model(MODEL_PATH):
            print(f"✅ Model loaded successfully!")
            print(f"🚀 Starting server...")
            app.run(host='0.0.0.0', port=5000, debug=True)
        else:
            print("❌ Failed to load model. Please check the model file.")
    else:
        print(f"❌ Model file not found: {MODEL_PATH}")
        print("📝 Please place your .h5 model file in the same directory as this script.")
        print("💡 You can also update the MODEL_PATH variable to point to your model file.")
