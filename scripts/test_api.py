import requests
import json

def test_health():
    """ทดสอบ health check endpoint"""
    try:
        response = requests.get('http://localhost:5000/health')
        print("Health Check:")
        print(json.dumps(response.json(), indent=2))
        return response.status_code == 200
    except Exception as e:
        print(f"Health check failed: {e}")
        return False

def test_prediction(image_path):
    """ทดสอบการทำนายด้วยภาพ"""
    try:
        with open(image_path, 'rb') as f:
            files = {'image': f}
            response = requests.post('http://localhost:5000/predict', files=files)
        
        print(f"\nPrediction for {image_path}:")
        print(json.dumps(response.json(), indent=2))
        return response.status_code == 200
    except Exception as e:
        print(f"Prediction test failed: {e}")
        return False

def test_model_info():
    """ทดสอบ model info endpoint"""
    try:
        response = requests.get('http://localhost:5000/model/info')
        print("\nModel Info:")
        print(json.dumps(response.json(), indent=2))
        return response.status_code == 200
    except Exception as e:
        print(f"Model info test failed: {e}")
        return False

if __name__ == '__main__':
    print("🧪 Testing API endpoints...")
    
    # ทดสอบ health check
    if test_health():
        print("✅ Health check passed")
    else:
        print("❌ Health check failed")
    
    # ทดสอบ model info
    if test_model_info():
        print("✅ Model info passed")
    else:
        print("❌ Model info failed")
    
    # ทดสอบการทำนาย (ต้องมีไฟล์ภาพ)
    # test_image_path = "test_leaf.jpg"  # เปลี่ยนเป็นพาธของภาพทดสอบ
    # if test_prediction(test_image_path):
    #     print("✅ Prediction test passed")
    # else:
    #     print("❌ Prediction test failed")
