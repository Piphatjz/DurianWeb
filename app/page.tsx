"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Upload, Camera, Leaf, AlertTriangle, CheckCircle, Info } from "lucide-react"
import Image from "next/image"

interface AnalysisResult {
  disease: string
  confidence: number
  severity: string
  description: string
  treatment: string
  prevention: string
}

// อัปเดตข้อมูลโรคให้ตรงกับโมเดลของคุณ
const diseaseInfo = {
  ALGAL_LEAF_SPOT: {
    name: "โรคใบจุดสาหร่าย",
    description: "เกิดจากสาหร่ายที่เจริญเติบโตบนผิวใบ ทำให้เกิดจุดสีเขียวเข้มหรือสีน้ำตาลบนใบ",
    treatment: "ฉีดพ่นสารป้องกันกำจัดสาหร่าย เช่น คอปเปอร์ซัลเฟต หรือใช้น้ำมันพืชผสมสบู่",
    prevention: "รักษาความชื้นให้เหมาะสม ตัดแต่งกิ่งให้อากาศถ่ายเทดี หลีกเลี่ยงการรดน้ำใส่ใบ",
  },
  ALLOCARIDARA_ATTACK: {
    name: "การโจมตีของแมลง Allocaridara",
    description: "แมลงดูดกินน้ำเลี้ยงจากใบ ทำให้ใบเหี่ยวเฉา เปลี่ยนสี และอาจร่วงหล่น",
    treatment: "ฉีดพ่นสารกำจัดแมลง เช่น อิมิดาคลอพริด หรือใช้สารชีวภาพ เช่น น้ำมันนีม",
    prevention: "ตรวจสอบต้นไม้เป็นประจำ ใช้กับดักแมลง รักษาสภาพแวดล้อมให้สะอาด",
  },
  HEALTHY_LEAF: {
    name: "ใบปกติ",
    description: "ใบทุเรียนมีสภาพปกติ สีเขียวสด ไม่มีอาการผิดปกติ",
    treatment: "ไม่จำเป็นต้องรักษา",
    prevention: "ดูแลรักษาตามปกติ รดน้ำและใส่ปุ๋ยอย่างสม่ำเสมอ",
  },
  LEAF_BLIGHT: {
    name: "โรคใบไหม้",
    description: "เกิดจากเชื้อราที่ทำให้ใบเกิดจุดสีน้ำตาล แล้วขยายเป็นแผลใหญ่ ใบแห้งเหี่ยวและร่วงหล่น",
    treatment: "ฉีดพ่นสารป้องกันกำจัดเชื้อรา เช่น แมนโคเซบ หรือคอปเปอร์ออกซิคลอไรด์",
    prevention: "หลีกเลี่ยงความชื้นสูง ตัดแต่งกิ่งให้อากาศถ่ายเท เก็บใบที่ติดเชื้อทิ้ง",
  },
  PHOMOPSIS_LEAF_SPOT: {
    name: "โรคใบจุด Phomopsis",
    description: "เกิดจากเชื้อรา Phomopsis ทำให้เกิดจุดสีน้ำตาลมีขอบสีเหลือง อาจมีวงกลมเป็นชั้นๆ",
    treatment: "ใช้สารป้องกันกำจัดเชื้อรา เช่น โพรพิโคนาโซล หรือเทบูโคนาโซล",
    prevention: "รักษาสุขอนามัยของสวน เก็บใบที่ร่วงหล่น หลีกเลี่ยงการรดน้ำใส่ใบ",
  },
}

export default function DurianDiseaseDetector() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [dragActive, setDragActive] = useState(false)

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string)
        setAnalysisResult(null)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader()
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string)
        setAnalysisResult(null)
      }
      reader.readAsDataURL(file)
    }
  }

  // อัปเดตฟังก์ชัน analyzeImage
  const analyzeImage = async () => {
    if (!selectedImage) return

    setIsAnalyzing(true)

    try {
      // เรียกใช้ API ของคุณ
      const formData = new FormData()

      // แปลง base64 เป็น blob
      const response = await fetch(selectedImage)
      const blob = await response.blob()
      formData.append("image", blob, "leaf.jpg")

      const apiResponse = await fetch("http://localhost:5000/predict", {
      method: "POST",
      body: formData,
      })


      if (!apiResponse.ok) {
        throw new Error("Analysis failed")
      }

      const result = await apiResponse.json()
      const diseaseKey = result.disease as keyof typeof diseaseInfo
      const info = diseaseInfo[diseaseKey]

      setAnalysisResult({
        disease: info.name,
        confidence: result.confidence,
        severity: result.severity || (diseaseKey === "HEALTHY_LEAF" ? "ปกติ" : "ต้องรักษา"),
        description: info.description,
        treatment: info.treatment,
        prevention: info.prevention,
      })
    } catch (error) {
      console.error("Analysis error:", error)
      // แสดง error message ให้ผู้ใช้
      setAnalysisResult({
        disease: "เกิดข้อผิดพลาด",
        confidence: 0,
        severity: "ไม่สามารถวิเคราะห์ได้",
        description: "ไม่สามารถวิเคราะห์ภาพได้ กรุณาลองใหม่อีกครั้ง",
        treatment: "ลองอัปโหลดภาพใหม่",
        prevention: "ตรวจสอบว่าภาพชัดเจนและเป็นใบทุเรียน",
      })
    } finally {
      setIsAnalyzing(false)
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "รุนแรง":
        return "destructive"
      case "ปานกลาง":
        return "default"
      case "เล็กน้อย":
        return "secondary"
      default:
        return "default"
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return "text-green-600"
    if (confidence >= 70) return "text-yellow-600"
    return "text-red-600"
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Leaf className="h-8 w-8 text-green-600" />
            <h1 className="text-4xl font-bold text-gray-800">ระบบตรวจจับโรคทุเรียน</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            อัปโหลดภาพถ่ายใบทุเรียนเพื่อตรวจสอบโรคและรับคำแนะนำการรักษาจาก AI
          </p>
        </div>

        <Tabs defaultValue="detect" className="max-w-4xl mx-auto">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="detect">ตรวจจับโรค</TabsTrigger>
            <TabsTrigger value="info">ข้อมูลโรค</TabsTrigger>
          </TabsList>
          <TabsContent value="detect" className="space-y-6">
            {/* Upload Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="h-5 w-5" />
                  อัปโหลดภาพใบทุเรียน
                </CardTitle>
                <CardDescription>เลือกภาพใบทุเรียนที่ต้องการตรวจสอบ (รองรับไฟล์ JPG, PNG)</CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                    dragActive ? "border-green-500 bg-green-50" : "border-gray-300 hover:border-green-400"
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  {selectedImage ? (
                    <div className="space-y-4">
                      <div className="relative w-full max-w-md mx-auto">
                        <Image
                          src={selectedImage || "/placeholder.svg"}
                          alt="Selected leaf"
                          width={400}
                          height={300}
                          className="rounded-lg object-cover w-full h-64"
                        />
                      </div>
                      <Button
                        onClick={() => {
                          setSelectedImage(null)
                          setAnalysisResult(null)
                        }}
                        variant="outline"
                      >
                        เลือกภาพใหม่
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <Upload className="h-12 w-12 text-gray-400 mx-auto" />
                      <div>
                        <p className="text-lg font-medium text-gray-700">ลากและวางภาพที่นี่ หรือ</p>
                        <label htmlFor="image-upload">
                          <Button variant="outline" className="mt-2 bg-transparent" asChild>
                            <span>เลือกไฟล์</span>
                          </Button>
                        </label>
                        <input
                          id="image-upload"
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {selectedImage && (
                  <div className="mt-6 text-center">
                    <Button
                      onClick={analyzeImage}
                      disabled={isAnalyzing}
                      className="bg-green-600 hover:bg-green-700"
                      size="lg"
                    >
                      {isAnalyzing ? "กำลังวิเคราะห์..." : "วิเคราะห์ภาพ"}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Analysis Progress */}
            {isAnalyzing && (
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
                      <span>กำลังวิเคราะห์ภาพด้วย AI...</span>
                    </div>
                    <Progress value={66} className="w-full" />
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Results */}
            {analysisResult && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {analysisResult.disease === "ใบปกติ" ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-orange-600" />
                    )}
                    ผลการวิเคราะห์
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <h3 className="font-semibold text-gray-700">โรคที่พบ</h3>
                      <p className="text-xl font-bold text-gray-900 mt-1">{analysisResult.disease}</p>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <h3 className="font-semibold text-gray-700">ความมั่นใจ</h3>
                      <p className={`text-xl font-bold mt-1 ${getConfidenceColor(analysisResult.confidence)}`}>
                        {analysisResult.confidence}%
                      </p>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <h3 className="font-semibold text-gray-700">ความรุนแรง</h3>
                      <Badge variant={getSeverityColor(analysisResult.severity)} className="mt-1">
                        {analysisResult.severity}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Alert>
                      <Info className="h-4 w-4" />
                      <AlertDescription>
                        <strong>รายละเอียด:</strong> {analysisResult.description}
                      </AlertDescription>
                    </Alert>

                    {analysisResult.disease !== "ใบปกติ" && (
                      <>
                        <Alert>
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            <strong>การรักษา:</strong> {analysisResult.treatment}
                          </AlertDescription>
                        </Alert>

                        <Alert>
                          <CheckCircle className="h-4 w-4" />
                          <AlertDescription>
                            <strong>การป้องกัน:</strong> {analysisResult.prevention}
                          </AlertDescription>
                        </Alert>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          
          <TabsContent value="info">
            <div className="grid gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>ข้อมูลโรคทุเรียนที่ระบบสามารถตรวจจับได้</CardTitle>
                  <CardDescription>รายละเอียดเกี่ยวกับโรคและศัตรูพืชที่ระบบ AI สามารถระบุได้</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4">
                    {Object.entries(diseaseInfo).map(([diseaseKey, info]) => (
                      <Card key={diseaseKey} className="p-4">
                        <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
                          {diseaseKey === "HEALTHY_LEAF" ? (
                            <CheckCircle className="h-5 w-5 text-green-600" />
                          ) : (
                            <AlertTriangle className="h-5 w-5 text-orange-600" />
                          )}
                          {info.name}
                          <Badge variant="outline" className="ml-2 text-xs">
                            {diseaseKey}
                          </Badge>
                        </h3>
                        <div className="space-y-2 text-sm">
                          <p>
                            <strong>รายละเอียด:</strong> {info.description}
                          </p>
                          <p>
                            <strong>การรักษา:</strong> {info.treatment}
                          </p>
                          <p>
                            <strong>การป้องกัน:</strong> {info.prevention}
                          </p>
                        </div>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
