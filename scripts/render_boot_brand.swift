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
let movieURL = outputDirectory.appendingPathComponent("beyond-planner-intro-v7.mp4")
let posterURL = outputDirectory.appendingPathComponent("beyond-planner-intro-v7.jpg")
if FileManager.default.fileExists(atPath: movieURL.path) {
    try FileManager.default.removeItem(at: movieURL)
}

let forest = CGColor(red: 0.055, green: 0.13, blue: 0.105, alpha: 1)
let gold = CGColor(red: 0.86, green: 0.73, blue: 0.46, alpha: 1)
let handRed = CGColor(red: 0.96, green: 0.16, blue: 0.20, alpha: 1)
let paper = CGColor(red: 0.97, green: 0.96, blue: 0.91, alpha: 1)
let displayFont = CTFontCreateUIFontForLanguage(.emphasizedSystem, 136, nil)!
let detailFont = CTFontCreateUIFontForLanguage(.system, 108, nil)!

func textLine(_ text: String, font: CTFont, tracking: CGFloat = 0, color: CGColor = forest) -> CTLine {
    let attributes: [NSAttributedString.Key: Any] = [
        NSAttributedString.Key(kCTFontAttributeName as String): font,
        NSAttributedString.Key(kCTForegroundColorAttributeName as String): color,
        NSAttributedString.Key(kCTKernAttributeName as String): tracking,
    ]
    return CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: attributes))
}

func ease(_ start: Double, _ end: Double, _ time: Double) -> Double {
    let p = max(0, min(1, (time - start) / (end - start)))
    return p * p * (3 - 2 * p)
}

func blend(_ from: CGColor, into to: CGColor, progress: Double) -> CGColor {
    let a = from.components!, b = to.components!, p = CGFloat(progress)
    return CGColor(red: a[0] + (b[0] - a[0]) * p,
                   green: a[1] + (b[1] - a[1]) * p,
                   blue: a[2] + (b[2] - a[2]) * p, alpha: 1)
}

func drawHand(in context: CGContext, center: CGPoint, angle: Double, length: CGFloat, color: CGColor) {
    context.setStrokeColor(color)
    context.setLineWidth(26)
    context.setLineCap(.round)
    context.move(to: center)
    context.addLine(to: CGPoint(x: center.x + cos(angle) * length, y: center.y + sin(angle) * length))
    context.strokePath()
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
    // Both angles decrease in this y-up canvas: one calm clockwise sweep,
    // followed by a small clockwise settle and the final red-check transition.
    // The app still exits immediately when data is ready.
    let camera = 1 + 0.018 * pow(sin(phase * .pi), 2)
    context.translateBy(x: 640, y: 360)
    context.scaleBy(x: camera, y: camera)
    context.translateBy(x: -640, y: -360)
    let progress = max(0, min(1, time / 2.45))
    let sweep = progress - 0.075 * sin(progress * 2 * .pi)
    let check = ease(2.45, 3.05, time)
    let pivot = CGPoint(x: 640 - 30 * check, y: 505 - 60 * check)
    let longAngle = .pi / 3 - sweep * 2 * .pi - check * .pi / 12
    let shortAngle = -.pi / 4 - sweep * 11 * .pi / 12 - check * .pi / 12
    drawHand(in: context, center: pivot, angle: shortAngle, length: 95,
             color: blend(paper, into: handRed, progress: check))
    drawHand(in: context, center: pivot, angle: longAngle, length: 165,
             color: blend(gold, into: handRed, progress: check))

    let title = textLine("BEYOND", font: displayFont, tracking: 5, color: paper)
    let titleWidth = CTLineGetTypographicBounds(title, nil, nil, nil)
    context.textPosition = CGPoint(x: (Double(width) - titleWidth) / 2 + 2.5, y: 215)
    CTLineDraw(title, context)

    // PLANNER is a legible part of the wordmark, not a tiny spaced caption.
    let subtitleTracking: CGFloat = 7
    let subtitle = textLine("PLANNER", font: detailFont, tracking: subtitleTracking, color: paper)
    let subtitleWidth = CTLineGetTypographicBounds(subtitle, nil, nil, nil)
    context.textPosition = CGPoint(x: (Double(width) - subtitleWidth) / 2 + subtitleTracking / 2, y: 92)
    CTLineDraw(subtitle, context)
    context.setAlpha(1)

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
        AVVideoAverageBitRateKey: 760_000,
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
        // Match the opening frame so red appears only at the film's ending,
        // without a red-poster flash before playback starts.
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
