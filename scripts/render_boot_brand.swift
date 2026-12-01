// Run from the repository root with swift scripts/render_boot_brand.swift.
import AVFoundation
import CoreGraphics
import CoreText
import Foundation
import ImageIO
import UniformTypeIdentifiers

let width = 1280
let height = 720
let frameRate: Int32 = 60
let duration = 3.2
let outputDirectory = URL(fileURLWithPath: CommandLine.arguments.dropFirst().first ?? "dashboard/assets/boot", isDirectory: true)
try FileManager.default.createDirectory(at: outputDirectory, withIntermediateDirectories: true)
let movieURL = outputDirectory.appendingPathComponent("beyond-planner-intro-v4.mp4")
let posterURL = outputDirectory.appendingPathComponent("beyond-planner-intro-v4.jpg")
if FileManager.default.fileExists(atPath: movieURL.path) {
    try FileManager.default.removeItem(at: movieURL)
}

let forest = CGColor(red: 0.055, green: 0.13, blue: 0.105, alpha: 1)
let gold = CGColor(red: 0.86, green: 0.73, blue: 0.46, alpha: 1)
let paper = CGColor(red: 0.97, green: 0.96, blue: 0.91, alpha: 1)
let displayFont = CTFontCreateUIFontForLanguage(.emphasizedSystem, 154, nil)!
let detailFont = CTFontCreateUIFontForLanguage(.system, 31, nil)!

func textLine(_ text: String, font: CTFont, tracking: CGFloat = 0, color: CGColor = forest) -> CTLine {
    let attributes: [NSAttributedString.Key: Any] = [
        NSAttributedString.Key(kCTFontAttributeName as String): font,
        NSAttributedString.Key(kCTForegroundColorAttributeName as String): color,
        NSAttributedString.Key(kCTKernAttributeName as String): tracking,
    ]
    return CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: attributes))
}

func drawHand(in context: CGContext, center: CGPoint, angle: Double,
              length: CGFloat, width: CGFloat, color: CGColor) {
    context.saveGState()
    context.translateBy(x: center.x, y: center.y)
    context.rotate(by: angle)
    let hand = CGMutablePath()
    hand.move(to: CGPoint(x: -18, y: 0))
    hand.addQuadCurve(to: CGPoint(x: -12, y: -width / 2), control: CGPoint(x: -18, y: -width / 2))
    hand.addLine(to: CGPoint(x: 12, y: -width / 2))
    hand.addLine(to: CGPoint(x: length - 4, y: -width * 0.16))
    hand.addQuadCurve(to: CGPoint(x: length, y: 0), control: CGPoint(x: length, y: -width * 0.16))
    hand.addQuadCurve(to: CGPoint(x: length - 4, y: width * 0.16), control: CGPoint(x: length, y: width * 0.16))
    hand.addLine(to: CGPoint(x: 12, y: width / 2))
    hand.addLine(to: CGPoint(x: -12, y: width / 2))
    hand.addQuadCurve(to: CGPoint(x: -18, y: 0), control: CGPoint(x: -18, y: width / 2))
    hand.closeSubpath()
    context.setShadow(offset: .zero, blur: 9, color: CGColor(red: 0.86, green: 0.73, blue: 0.46, alpha: 0.24))
    context.setFillColor(color)
    context.addPath(hand)
    context.fillPath()
    context.setShadow(offset: .zero, blur: 0, color: nil)
    context.addPath(hand)
    context.clip()
    let sheen = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(),
                           colors: [color, paper, color] as CFArray, locations: [0, 0.52, 1])!
    context.drawLinearGradient(sheen, start: CGPoint(x: 0, y: -width / 2),
                               end: CGPoint(x: 0, y: width / 2), options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
    context.restoreGState()
}

func drawBrand(in context: CGContext, time: Double) {
    let canvas = CGRect(x: 0, y: 0, width: width, height: height)
    context.setFillColor(forest)
    context.fill(canvas)
    let phase = time / duration
    let colors = [CGColor(red: 0.12, green: 0.25, blue: 0.19, alpha: 1), forest] as CFArray
    let gradient = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors, locations: [0, 1])!
    context.drawRadialGradient(gradient, startCenter: CGPoint(x: 640, y: 380), startRadius: 0,
                               endCenter: CGPoint(x: 640, y: 380), endRadius: 650, options: [.drawsAfterEndLocation])

    context.saveGState()
    // A closed motion cycle keeps the large dial and wordmark visible even
    // when canonical data is ready before the first quarter-second has elapsed.
    let camera = 1 + 0.018 * pow(sin(phase * .pi), 2)
    context.translateBy(x: 640, y: 360)
    context.scaleBy(x: camera, y: camera)
    context.translateBy(x: -640, y: -360)
    let dialCenter = CGPoint(x: 640, y: 495)
    let radius: CGFloat = 142
    context.setLineCap(.round)
    context.saveGState()
    context.setStrokeColor(gold)
    context.setAlpha(0.42)
    context.setLineWidth(1.5)
    context.strokeEllipse(in: CGRect(x: dialCenter.x - radius, y: dialCenter.y - radius,
                                     width: radius * 2, height: radius * 2))
    for tick in 0..<60 {
        let major = tick % 5 == 0
        let direction = Double(tick) * .pi / 30
        let inner = radius - (major ? 15 : 5)
        context.setAlpha(major ? 0.9 : 0.25)
        context.setLineWidth(major ? 3 : 1)
        context.move(to: CGPoint(x: dialCenter.x + cos(direction) * inner, y: dialCenter.y + sin(direction) * inner))
        context.addLine(to: CGPoint(x: dialCenter.x + cos(direction) * (radius - 3), y: dialCenter.y + sin(direction) * (radius - 3)))
        context.strokePath()
    }
    context.restoreGState()

    // Both hands move from the first frames, with a smooth acceleration and
    // deceleration. Integer turns and matching endpoint velocity avoid a loop jump.
    let sweep = phase + 0.075 * sin(phase * 2 * .pi)
    let minuteAngle = .pi / 3 - sweep * 4 * .pi
    let hourAngle = .pi * 5 / 6 - sweep * 2 * .pi
    context.saveGState()
    context.setStrokeColor(gold)
    for segment in 0..<12 {
        let start = minuteAngle + 0.06 + Double(segment) * 0.075
        context.setAlpha(0.23 * (1 - CGFloat(segment) / 12))
        context.setLineWidth(2.6)
        context.addArc(center: dialCenter, radius: 119, startAngle: start, endAngle: start + 0.075, clockwise: false)
        context.strokePath()
    }
    context.restoreGState()
    drawHand(in: context, center: dialCenter, angle: hourAngle, length: 82, width: 13, color: paper)
    drawHand(in: context, center: dialCenter, angle: minuteAngle, length: 116, width: 9, color: gold)
    context.setFillColor(gold)
    context.fillEllipse(in: CGRect(x: dialCenter.x - 9, y: dialCenter.y - 9, width: 18, height: 18))
    context.setFillColor(forest)
    context.fillEllipse(in: CGRect(x: dialCenter.x - 4, y: dialCenter.y - 4, width: 8, height: 8))

    let title = textLine("BEYOND", font: displayFont, tracking: 5, color: paper)
    let titleWidth = CTLineGetTypographicBounds(title, nil, nil, nil)
    context.textPosition = CGPoint(x: (Double(width) - titleWidth) / 2 + 2.5, y: 216)
    CTLineDraw(title, context)

    let subtitleTracking: CGFloat = 17
    let subtitle = textLine("PLANNER", font: detailFont, tracking: subtitleTracking, color: paper)
    let subtitleWidth = CTLineGetTypographicBounds(subtitle, nil, nil, nil)
    context.setAlpha(0.86)
    context.textPosition = CGPoint(x: (Double(width) - subtitleWidth) / 2 + subtitleTracking / 2, y: 151)
    CTLineDraw(subtitle, context)
    context.setAlpha(1)

    let rule = CGRect(x: 510, y: 116, width: 260, height: 1)
    context.setFillColor(CGColor(red: 0.86, green: 0.73, blue: 0.46, alpha: 0.4))
    context.fill(rule)
    context.restoreGState()
}

let writer = try AVAssetWriter(outputURL: movieURL, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let settings: [String: Any] = [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: width,
    AVVideoHeightKey: height,
    AVVideoColorPropertiesKey: [
        AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
        AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
        AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
    ],
    AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: 800_000,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264BaselineAutoLevel,
        AVVideoExpectedSourceFrameRateKey: frameRate,
        AVVideoMaxKeyFrameIntervalKey: frameRate,
        AVVideoAllowFrameReorderingKey: false,
    ],
]
let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB,
    kCVPixelBufferWidthKey as String: width,
    kCVPixelBufferHeightKey as String: height,
    kCVPixelBufferCGImageCompatibilityKey as String: true,
    kCVPixelBufferCGBitmapContextCompatibilityKey as String: true,
])
writer.add(input)
guard writer.startWriting() else { throw writer.error! }
writer.startSession(atSourceTime: .zero)
let frameCount = Int(duration * Double(frameRate))

for frame in 0..<frameCount {
    while !input.isReadyForMoreMediaData {
        if writer.status == .failed { throw writer.error! }
        Thread.sleep(forTimeInterval: 0.002)
    }
    var buffer: CVPixelBuffer?
    guard let pool = adaptor.pixelBufferPool,
          CVPixelBufferPoolCreatePixelBuffer(nil, pool, &buffer) == kCVReturnSuccess,
          let pixelBuffer = buffer else { fatalError("Unable to allocate a video frame") }
    CVPixelBufferLockBaseAddress(pixelBuffer, [])
    CVBufferSetAttachment(pixelBuffer, kCVImageBufferCGColorSpaceKey,
                          CGColorSpace(name: CGColorSpace.sRGB)!, .shouldPropagate)
    let context = CGContext(data: CVPixelBufferGetBaseAddress(pixelBuffer), width: width, height: height,
                            bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(pixelBuffer),
                            space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue)!
    drawBrand(in: context, time: Double(frame) / Double(frameRate))
    if frame == 0 {
        let destination = CGImageDestinationCreateWithURL(posterURL as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
        CGImageDestinationAddImage(destination, context.makeImage()!, [kCGImageDestinationLossyCompressionQuality: 0.9] as CFDictionary)
        guard CGImageDestinationFinalize(destination) else { fatalError("Unable to write the poster") }
    }
    CVPixelBufferUnlockBaseAddress(pixelBuffer, [])
    guard adaptor.append(pixelBuffer, withPresentationTime: CMTime(value: Int64(frame), timescale: frameRate)) else {
        throw writer.error ?? NSError(domain: "BootVideo", code: 1)
    }
}
input.markAsFinished()
let finished = DispatchSemaphore(value: 0)
writer.finishWriting { finished.signal() }
guard finished.wait(timeout: .now() + 60) == .success, writer.status == .completed else {
    throw writer.error ?? NSError(domain: "BootVideo", code: 2)
}
for intermediate in try FileManager.default.contentsOfDirectory(at: outputDirectory, includingPropertiesForKeys: nil)
where intermediate.lastPathComponent.hasPrefix(movieURL.lastPathComponent + ".sb-") {
    try FileManager.default.removeItem(at: intermediate)
}
print("Rendered \(frameCount) silent frames at \(width)×\(height).")
print(movieURL.path)
print(posterURL.path)
