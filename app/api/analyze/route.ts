import { type NextRequest, NextResponse } from "next/server"
import { durianModel } from "@/lib/model-integration"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const image = formData.get("image") as File

    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 })
    }

    // ตรวจสอบประเภทไฟล์
    if (!image.type.startsWith("image/")) {
      return NextResponse.json({ error: "Invalid file type. Please upload an image." }, { status: 400 })
    }

    // ตรวจสอบขนาดไฟล์ (จำกัดที่ 10MB)
    if (image.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "File too large. Please upload an image smaller than 10MB." }, { status: 400 })
    }

    // แปลงภาพเป็น buffer
    const imageBuffer = await image.arrayBuffer()
    const uint8Array = new Uint8Array(imageBuffer)

    // เรียกใช้โมเดล AI
    const prediction = await durianModel.predict(uint8Array)
    const result = durianModel.processResult(prediction)

    return NextResponse.json({
      disease: prediction.class,
      confidence: result.confidence,
      severity: result.severity,
      displayName: result.disease,
      probabilities: prediction.probabilities,
    })
  } catch (error) {
    console.error("Analysis error:", error)
    return NextResponse.json(
      {
        error: "Analysis failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
