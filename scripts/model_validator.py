import tensorflow as tf
import numpy as np
from PIL import Image
import os

def validate_model(model_path):
    """ตรวจสอบโมเดลและแสดงข้อมูล"""
    try:
        print(f"🔍 Validating model: {model_path}")
        
        # โหลดโมเดล
        model = tf.keras.models.load_model(model_path)
        print("✅ Model loaded successfully!")
        
        # แสดงข้อมูลโมเดล
        print(f"\n📊 Model Information:")
        print(f"Input shape: {model.input_shape}")
        print(f"Output shape: {model.output_shape}")
        print(f"Total parameters: {model.count_params():,}")
        
        # แสดงสถาปัตยกรรมโมเดล
        print(f"\n🏗️ Model Architecture:")
        model.summary()
        
        # ทดสอบการทำนายด้วยภาพสุ่ม
        print(f"\n🧪 Testing with random input...")
        input_shape = model.input_shape[1:]  # ไม่รวม batch dimension
        random_input = np.random.random((1,) + input_shape).astype(np.float32)
        
        prediction = model.predict(random_input, verbose=0)
        print(f"Prediction shape: {prediction.shape}")
        print(f"Prediction values: {prediction[0]}")
        print(f"Predicted class index: {np.argmax(prediction[0])}")
        
        return True
        
    except Exception as e:
        print(f"❌ Model validation failed: {str(e)}")
        return False

def check_tensorflow_gpu():
    """ตรวจสอบการรองรับ GPU"""
    print(f"\n🖥️ TensorFlow GPU Support:")
    print(f"TensorFlow version: {tf.__version__}")
    print(f"GPU available: {tf.config.list_physical_devices('GPU')}")
    print(f"Built with CUDA: {tf.test.is_built_with_cuda()}")

if __name__ == '__main__':
    model_path = input("Enter path to your .h5 model file: ").strip()
    
    if not os.path.exists(model_path):
        print(f"❌ Model file not found: {model_path}")
    else:
        validate_model(model_path)
        check_tensorflow_gpu()
