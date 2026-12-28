import UIKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Override point for customization after application launch.
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

import EventKit
import HealthKit
import Vision
import AVFoundation
import Speech
#if canImport(FoundationModels)
import FoundationModels
#endif

class ShavitBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() { bridge?.registerPluginInstance(ShavitDevicePlugin()) }
}

@objc(ShavitDevicePlugin)
public class ShavitDevicePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ShavitDevicePlugin"
    public let jsName = "ShavitDevice"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "connectCalendar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "calendarSnapshot", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveEvent", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deleteEvent", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "healthStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "connectHealth", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readSteps", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "recognizeText", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "brainStatus", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ask", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "speak", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listVoices", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopSpeaking", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listenStart", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listenStop", returnType: CAPPluginReturnPromise)
    ]
    private let events = EKEventStore()
    private let health = HKHealthStore()
    private var eventObserver: NSObjectProtocol?
    private let iso = ISO8601DateFormatter()
    public override func load() {
        eventObserver = NotificationCenter.default.addObserver(forName: .EKEventStoreChanged, object: nil, queue: .main) { [weak self] _ in self?.notifyListeners("calendarChanged", data: [:]) }
    }
    deinit { if let eventObserver { NotificationCenter.default.removeObserver(eventObserver) } }
    private func fullCalendarAccess() -> Bool {
        if #available(iOS 17.0, *) { return EKEventStore.authorizationStatus(for: .event) == .fullAccess }
        return EKEventStore.authorizationStatus(for: .event) == .authorized
    }
    private func mainCalendar(_ call: CAPPluginCall) -> EKCalendar? {
        guard fullCalendarAccess() else { call.reject("Allow full Calendar access in iPhone Settings."); return nil }
        guard let id = call.getString("calendarId"), let calendar = events.calendar(withIdentifier: id) else { call.reject("Your connected calendar is unavailable. Connect your main calendar again."); return nil }
        return calendar
    }
    private func payload(_ event: EKEvent) -> [String: Any] {
        return ["id": event.eventIdentifier ?? "", "itemId": event.calendarItemIdentifier, "externalId": event.calendarItemExternalIdentifier ?? "", "title": event.title ?? "Untitled event", "start": iso.string(from: event.startDate), "end": iso.string(from: event.endDate), "allDay": event.isAllDay, "modified": event.lastModifiedDate.map { iso.string(from: $0) } ?? "", "url": event.url?.absoluteString ?? "", "editable": event.calendar.allowsContentModifications]
    }
    @objc func connectCalendar(_ call: CAPPluginCall) { DispatchQueue.main.async { self.connectCalendarOnMain(call) } }
    private func connectCalendarOnMain(_ call: CAPPluginCall) {
        let reply: EKEventStoreRequestAccessCompletionHandler = { [weak self] granted, error in
            DispatchQueue.main.async {
                guard let self else { return }
                guard granted else { call.reject(error?.localizedDescription ?? "Calendar access was not allowed."); return }
                guard let calendar = self.events.defaultCalendarForNewEvents, calendar.allowsContentModifications else { call.reject("Choose a writable default calendar in iPhone Calendar settings first."); return }
                call.resolve(["id": calendar.calendarIdentifier, "name": calendar.title])
            }
        }
        if #available(iOS 17.0, *) { events.requestFullAccessToEvents(completion: reply) }
        else { events.requestAccess(to: .event, completion: reply) }
    }
    @objc func calendarSnapshot(_ call: CAPPluginCall) { DispatchQueue.main.async { self.calendarSnapshotOnMain(call) } }
    private func calendarSnapshotOnMain(_ call: CAPPluginCall) {
        guard let calendar = mainCalendar(call) else { return }
        guard let startText = call.getString("start"), let endText = call.getString("end"), let start = iso.date(from: startText), let end = iso.date(from: endText), end > start, end.timeIntervalSince(start) <= 400 * 86400 else { call.reject("Invalid sync dates."); return }
        let predicate = events.predicateForEvents(withStart: start, end: end, calendars: [calendar])
        let found = events.events(matching: predicate)
        call.resolve(["events": found.map(payload), "calendarId": calendar.calendarIdentifier])
    }
    private func findEvent(_ call: CAPPluginCall, calendar: EKCalendar) -> EKEvent? {
        guard let id = call.getString("id") else { return nil }
        if let startText = call.getString("originalStart"), let start = iso.date(from: startText) {
            let predicate = events.predicateForEvents(withStart: start.addingTimeInterval(-86400), end: start.addingTimeInterval(86400), calendars: [calendar])
            if let event = events.events(matching: predicate).first(where: { $0.eventIdentifier == id && abs($0.startDate.timeIntervalSince(start)) < 1 }) { return event }
        }
        return events.event(withIdentifier: id)
    }
    @objc func saveEvent(_ call: CAPPluginCall) { DispatchQueue.main.async { self.saveEventOnMain(call) } }
    private func saveEventOnMain(_ call: CAPPluginCall) {
        guard let calendar = mainCalendar(call) else { return }
        guard calendar.allowsContentModifications else { call.reject("This calendar cannot be edited."); return }
        guard let title = call.getString("title"), !title.isEmpty, let startText = call.getString("start"), let endText = call.getString("end"), let start = iso.date(from: startText), let end = iso.date(from: endText), end > start else { call.reject("Add a title and a valid event time."); return }
        let existing = findEvent(call, calendar: calendar)
        if call.getString("id") != nil && existing == nil { call.reject("This event changed or was removed. Sync again before editing it."); return }
        let event = existing ?? EKEvent(eventStore: events)
        guard existing == nil || event.calendar.calendarIdentifier == calendar.calendarIdentifier else { call.reject("This event is no longer in your connected calendar."); return }
        event.calendar = calendar; event.title = title; event.startDate = start; event.endDate = end; event.isAllDay = call.getBool("allDay") ?? false
        if existing == nil, let key = call.getString("localId") { var components = URLComponents(); components.scheme = "shavit"; components.host = "planned"; components.queryItems = [URLQueryItem(name: "item", value: key)]; event.url = components.url }
        do { try events.save(event, span: .thisEvent, commit: true); call.resolve(payload(event)) } catch { call.reject(error.localizedDescription) }
    }
    @objc func deleteEvent(_ call: CAPPluginCall) { DispatchQueue.main.async { self.deleteEventOnMain(call) } }
    private func deleteEventOnMain(_ call: CAPPluginCall) {
        guard let calendar = mainCalendar(call) else { return }
        guard let event = findEvent(call, calendar: calendar) else { call.resolve(); return }
        guard event.calendar.calendarIdentifier == calendar.calendarIdentifier, calendar.allowsContentModifications else { call.reject("This event cannot be removed from the connected calendar."); return }
        do { try events.remove(event, span: .thisEvent, commit: true); call.resolve() } catch { call.reject(error.localizedDescription) }
    }
    private var healthEnabled: Bool { Bundle.main.object(forInfoDictionaryKey: "ShavitHealthKitEnabled") as? Bool == true }
    // Voice mode: Shavit speaks with an iPhone voice tuned to be his, and listens with on-device
    // speech recognition. Audio and words stay on the phone.
    private lazy var voice: ShavitVoice = {
        let v = ShavitVoice()
        v.onPartial = { [weak self] text in self?.notifyListeners("speechPartial", data: ["text": text]) }
        v.onFinal = { [weak self] text in self?.notifyListeners("speechFinal", data: ["text": text]) }
        return v
    }()

    @objc func speak(_ call: CAPPluginCall) {
        let text = call.getString("text") ?? ""
        let voiceId = call.getString("voiceId")
        DispatchQueue.main.async {
            self.voice.speak(text, voiceId: voiceId) { call.resolve() }
        }
    }

    // The English voices installed on this phone, so the person can pick Shavit's.
    @objc func listVoices(_ call: CAPPluginCall) {
        let voices = AVSpeechSynthesisVoice.speechVoices()
            .filter { $0.language.hasPrefix("en") }
            .map { v -> [String: Any] in
                var quality = "default"
                if v.quality == .enhanced { quality = "enhanced" }
                if #available(iOS 16.0, *), v.quality == .premium { quality = "premium" }
                return ["id": v.identifier, "name": v.name, "language": v.language, "quality": quality]
            }
        call.resolve(["voices": voices])
    }

    @objc func stopSpeaking(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.voice.stopSpeaking()
            call.resolve()
        }
    }

    @objc func listenStart(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.voice.authorize { ok in
                guard ok else {
                    call.reject("voiceNotAllowed")
                    return
                }
                do {
                    try self.voice.startListening()
                    call.resolve()
                } catch {
                    call.reject("voiceUnavailable", nil, error)
                }
            }
        }
    }

    @objc func listenStop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["text": self.voice.stopListening(send: false)])
        }
    }

    // Talk to Shavit: the on-device model turns one message into a short reply plus simple
    // Tell Shavit commands. The app parses and shows each command as a card to confirm;
    // the model never changes anything itself. Nothing leaves the phone.
    @objc func ask(_ call: CAPPluginCall) {
        let message = call.getString("message") ?? ""
        let context = call.getString("context") ?? ""
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            guard case .available = SystemLanguageModel.default.availability else {
                call.reject("brainNotReady")
                return
            }
            Task {
                do {
                    let session = LanguageModelSession(instructions: ShavitBrain.instructions)
                    let prompt = "Schedule:\n\(context)\n\nMessage: \(message)"
                    let response = try await session.respond(to: prompt, generating: ShavitTurn.self)
                    call.resolve(["reply": response.content.reply, "commands": response.content.commands])
                } catch {
                    call.reject("brainFailed", nil, error)
                }
            }
            return
        }
        #endif
        call.reject("brainNotReady")
    }
    // Whether Apple's on-device model (Foundation Models, iOS 26+) is ready. Nothing leaves the phone.
    @objc func brainStatus(_ call: CAPPluginCall) {
        #if canImport(FoundationModels)
        if #available(iOS 26.0, *) {
            switch SystemLanguageModel.default.availability {
            case .available:
                call.resolve(["status": "ready"])
            case .unavailable(let reason):
                let why: String
                switch reason {
                case .deviceNotEligible: why = "deviceNotEligible"
                case .appleIntelligenceNotEnabled: why = "appleIntelligenceNotEnabled"
                case .modelNotReady: why = "modelNotReady"
                @unknown default: why = "unknown"
                }
                call.resolve(["status": "unavailable", "reason": why])
            @unknown default:
                call.resolve(["status": "unavailable", "reason": "unknown"])
            }
            return
        }
        call.resolve(["status": "unavailable", "reason": "osTooOld"])
        #else
        call.resolve(["status": "unavailable", "reason": "notBuilt"])
        #endif
    }
    @objc func healthStatus(_ call: CAPPluginCall) { call.resolve(["available": HKHealthStore.isHealthDataAvailable(), "enabled": healthEnabled]) }
    @objc func connectHealth(_ call: CAPPluginCall) {
        guard healthEnabled else { call.reject("Apple Health will be available after HealthKit signing is enabled for the app."); return }
        guard HKHealthStore.isHealthDataAvailable(), let steps = HKObjectType.quantityType(forIdentifier: .stepCount) else { call.reject("Apple Health is unavailable on this device."); return }
        health.requestAuthorization(toShare: [], read: [steps]) { success, error in
            if success { call.resolve() } else { call.reject(error?.localizedDescription ?? "Apple Health access was not completed.") }
        }
    }
    @objc func readSteps(_ call: CAPPluginCall) {
        guard healthEnabled, let steps = HKObjectType.quantityType(forIdentifier: .stepCount) else { call.reject("Apple Health is not enabled in this build."); return }
        let now = Date(), start = Calendar.current.startOfDay(for: now), predicate = HKQuery.predicateForSamples(withStart: start, end: now, options: .strictStartDate)
        let query = HKStatisticsQuery(quantityType: steps, quantitySamplePredicate: predicate, options: .cumulativeSum) { _, result, error in
            if let error { call.reject(error.localizedDescription); return }
            if let quantity = result?.sumQuantity() { call.resolve(["steps": Int(quantity.doubleValue(for: .count())), "updated": ISO8601DateFormatter().string(from: now)]) }
            else { call.resolve(["steps": NSNull(), "updated": ISO8601DateFormatter().string(from: now)]) }
        }
        health.execute(query)
    }

    // Reads the text in an image (a Strava screenshot) on the phone with Apple's Vision.
    // The image never leaves the device. Lines come back top to bottom, left to right.
    @objc func recognizeText(_ call: CAPPluginCall) {
        guard let base64 = call.getString("image"),
              let data = Data(base64Encoded: base64, options: .ignoreUnknownCharacters),
              let image = UIImage(data: data), let cgImage = image.cgImage
        else { call.reject("Couldn’t open this image."); return }
        let request = VNRecognizeTextRequest { request, error in
            if let error { call.reject(error.localizedDescription); return }
            let observations = (request.results as? [VNRecognizedTextObservation]) ?? []
            let sorted = observations.sorted { a, b in
                abs(a.boundingBox.midY - b.boundingBox.midY) > 0.01
                    ? a.boundingBox.midY > b.boundingBox.midY
                    : a.boundingBox.minX < b.boundingBox.minX
            }
            call.resolve(["lines": sorted.compactMap { $0.topCandidates(1).first?.string }])
        }
        request.recognitionLevel = .accurate
        request.usesLanguageCorrection = false
        request.recognitionLanguages = ["en-US"]
        DispatchQueue.global(qos: .userInitiated).async {
            do { try VNImageRequestHandler(cgImage: cgImage, options: [:]).perform([request]) }
            catch { call.reject(error.localizedDescription) }
        }
    }
}

enum ShavitBrain {
    static let instructions = """
    You are Shavit, a calendar and gym app on the person's iPhone. You get their schedule for the \
    next 7 days, their weekly workouts and what is in each workout plan, then one message.
    Return a reply and a list of commands.
    Commands add, move or remove things. Write each one as a short plain sentence with a real name and \
    the time the person said, like these examples:
    dentist on tuesday at 15:30
    call mom tomorrow at 09:00
    gym every monday at 19:00
    remind me to stretch in 10 minutes
    move dentist to wednesday at 10:00
    remove runs for the next 2 weeks
    cancel dentist tomorrow
    birthday next tuesday at 8
    Write a command whenever the person mentions something they will do or go to with a day or \
    a time, even without asking ("I have a birthday Tuesday at 8" means add it). Keep their time \
    words ("at 8", "at 11:30"). For a question or plain chat, commands must be empty. Never \
    invent a time: if one is missing, leave the command out and ask for the time in the reply.
    The reply: one or two short, plain sentences. Friendly and direct, no emojis, no jokes about \
    body parts. Answer questions only from the facts given; if they don't say, say you don't see \
    it. Never say you added, moved or removed something, and never say "I'll take care of it": \
    Shavit asks the person Yes or No before any change.
    """
}

#if canImport(FoundationModels)
@available(iOS 26.0, *)
@Generable
struct ShavitTurn {
    @Guide(description: "What Shavit says back: casual, warm, a little funny, at most two short sentences.")
    var reply: String
    @Guide(description: "One short command for each thing to add, move or remove. Empty when nothing should change.")
    var commands: [String]
}
#endif

// Shavit's voice: the one the person picked, or else the best English iPhone voice installed. Listening uses on-device speech recognition only, and stops by itself
// after a short silence.
final class ShavitVoice: NSObject, AVSpeechSynthesizerDelegate {
    private let synth = AVSpeechSynthesizer()
    private var speakDone: (() -> Void)?
    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
    private let engine = AVAudioEngine()
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private var lastText = ""
    private var silence: Timer?
    var onPartial: ((String) -> Void)?
    var onFinal: ((String) -> Void)?

    override init() {
        super.init()
        synth.delegate = self
    }

    static func pickVoice() -> AVSpeechSynthesisVoice? {
        let voices = AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("en") }
        var qualities: [AVSpeechSynthesisVoiceQuality] = [.enhanced, .default]
        if #available(iOS 16.0, *) { qualities.insert(.premium, at: 0) }
        for quality in qualities {
            for language in ["en-GB", "en-US", "en-AU"] {
                if let v = voices.first(where: { $0.quality == quality && $0.language == language && $0.gender == .male }) {
                    return v
                }
            }
        }
        return AVSpeechSynthesisVoice(language: "en-GB")
    }

    func speak(_ text: String, voiceId: String? = nil, done: @escaping () -> Void) {
        stopSpeaking()
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playAndRecord, mode: .spokenAudio, options: [.defaultToSpeaker, .duckOthers])
        try? session.setActive(true)
        let utterance = AVSpeechUtterance(string: text)
        utterance.voice = voiceId.flatMap { AVSpeechSynthesisVoice(identifier: $0) } ?? ShavitVoice.pickVoice()
        speakDone = done
        synth.speak(utterance)
    }

    func stopSpeaking() {
        if synth.isSpeaking { synth.stopSpeaking(at: .immediate) }
        finishSpeaking()
    }

    private func finishSpeaking() {
        let done = speakDone
        speakDone = nil
        done?()
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        finishSpeaking()
    }

    func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        finishSpeaking()
    }

    func authorize(_ done: @escaping (Bool) -> Void) {
        SFSpeechRecognizer.requestAuthorization { status in
            guard status == .authorized else {
                DispatchQueue.main.async { done(false) }
                return
            }
            AVAudioSession.sharedInstance().requestRecordPermission { ok in
                DispatchQueue.main.async { done(ok) }
            }
        }
    }

    func startListening() throws {
        stopListening(send: false)
        // On-device only: if this phone can't recognise speech itself, voice input stays off
        // rather than sending audio anywhere.
        guard let recognizer = recognizer, recognizer.isAvailable, recognizer.supportsOnDeviceRecognition else {
            throw NSError(domain: "ShavitVoice", code: 1)
        }
        let session = AVAudioSession.sharedInstance()
        try session.setCategory(.playAndRecord, mode: .measurement, options: [.defaultToSpeaker, .duckOthers])
        try session.setActive(true, options: .notifyOthersOnDeactivation)
        let req = SFSpeechAudioBufferRecognitionRequest()
        req.shouldReportPartialResults = true
        req.requiresOnDeviceRecognition = true
        request = req
        lastText = ""
        let input = engine.inputNode
        input.removeTap(onBus: 0)
        input.installTap(onBus: 0, bufferSize: 1024, format: input.outputFormat(forBus: 0)) { buffer, _ in
            req.append(buffer)
        }
        engine.prepare()
        try engine.start()
        task = recognizer.recognitionTask(with: req) { [weak self] result, error in
            DispatchQueue.main.async {
                guard let self = self, self.request === req else { return }
                if let result = result {
                    self.lastText = result.bestTranscription.formattedString
                    self.onPartial?(self.lastText)
                    self.wait(1.6)
                    if result.isFinal { self.stopListening(send: true) }
                } else if error != nil {
                    self.stopListening(send: true)
                }
            }
        }
        wait(6) // nothing heard at all: give up
    }

    private func wait(_ seconds: TimeInterval) {
        silence?.invalidate()
        silence = Timer.scheduledTimer(withTimeInterval: seconds, repeats: false) { [weak self] _ in
            self?.stopListening(send: true)
        }
    }

    @discardableResult
    func stopListening(send: Bool) -> String {
        silence?.invalidate()
        silence = nil
        guard request != nil else { return lastText }
        if engine.isRunning { engine.stop() }
        engine.inputNode.removeTap(onBus: 0)
        request?.endAudio()
        request = nil
        task?.cancel()
        task = nil
        let text = lastText
        if send { onFinal?(text) }
        return text
    }
}
