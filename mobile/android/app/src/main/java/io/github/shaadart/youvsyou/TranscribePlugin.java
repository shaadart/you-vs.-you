package io.github.shaadart.youvsyou;

import android.content.Intent;
import android.media.AudioFormat;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayList;

/**
 * Voice notes: the phone's own speech recognizer writes down a note once it is recorded.
 *
 * The page records the note and keeps a 16 kHz, 16-bit mono copy; this reads that copy through
 * a pipe (Android 13+, EXTRA_AUDIO_SOURCE) as one segmented session, so a pause in the voice
 * does not end it. The recognizer that runs on the device is used whenever the phone has one;
 * otherwise the phone's default recognizer, asked to prefer working offline. Any phone with a
 * recognizer works, not one maker's: the page falls back to typing when there is none.
 */
@CapacitorPlugin(name = "Transcribe")
public class TranscribePlugin extends Plugin {

    private static final long LIMIT_MS = 150_000;  // a 1:30 note, with room to finish

    private boolean onDevice() {
        return Build.VERSION.SDK_INT >= 33 && SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext());
    }

    private boolean available() {
        return Build.VERSION.SDK_INT >= 33 && (onDevice() || SpeechRecognizer.isRecognitionAvailable(getContext()));
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", available());
        r.put("onDevice", onDevice());
        call.resolve(r);
    }

    @PluginMethod
    public void transcribe(PluginCall call) {
        if (!available()) {
            call.reject("No speech recognizer on this phone.", "unavailable");
            return;
        }
        String b64 = call.getString("pcm", "");
        int rate = call.getInt("rate", 16000);
        String lang = call.getString("lang", "en-US");
        byte[] pcm;
        try {
            pcm = Base64.decode(b64, Base64.DEFAULT);
        } catch (IllegalArgumentException e) {
            call.reject("The recording could not be read.", "bad-audio");
            return;
        }
        if (pcm.length < 2 || rate < 8000 || rate > 48000) {
            call.reject("The recording could not be read.", "bad-audio");
            return;
        }
        new Handler(Looper.getMainLooper()).post(() -> listen(call, pcm, rate, lang));
    }

    private void listen(PluginCall call, byte[] pcm, int rate, String lang) {
        final boolean local = onDevice();
        final SpeechRecognizer sr = local
            ? SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext())
            : SpeechRecognizer.createSpeechRecognizer(getContext());
        final ParcelFileDescriptor[] pipe;
        try {
            pipe = ParcelFileDescriptor.createPipe();
        } catch (IOException e) {
            sr.destroy();
            call.reject("The recognizer could not start.", "pipe");
            return;
        }
        // the whole note into the pipe, from its own thread: the recognizer reads at its own pace
        new Thread(() -> {
            try (OutputStream out = new ParcelFileDescriptor.AutoCloseOutputStream(pipe[1])) {
                out.write(pcm);
            } catch (IOException ignored) {
                // the recognizer stopped reading early; what it heard still comes back
            }
        }, "transcribe-feed").start();

        final StringBuilder words = new StringBuilder();
        final Handler main = new Handler(Looper.getMainLooper());
        final boolean[] done = {false};
        final Runnable finish = () -> {
            if (done[0]) return;
            done[0] = true;
            try {
                pipe[0].close();
            } catch (IOException ignored) {
                // already closed
            }
            sr.destroy();
            JSObject r = new JSObject();
            r.put("text", words.toString().trim());
            r.put("onDevice", local);
            call.resolve(r);
        };
        main.postDelayed(finish, LIMIT_MS);

        sr.setRecognitionListener(new RecognitionListener() {
            private void take(Bundle b) {
                ArrayList<String> heard = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (heard != null && !heard.isEmpty() && !heard.get(0).trim().isEmpty()) {
                    if (words.length() > 0) words.append(' ');
                    words.append(heard.get(0).trim());
                }
            }

            @Override public void onSegmentResults(Bundle b) { take(b); }
            @Override public void onEndOfSegmentedSession() { main.post(finish); }
            @Override public void onResults(Bundle b) { take(b); main.post(finish); }
            @Override public void onError(int error) { main.post(finish); }
            @Override public void onReadyForSpeech(Bundle b) {}
            @Override public void onBeginningOfSpeech() {}
            @Override public void onRmsChanged(float rms) {}
            @Override public void onBufferReceived(byte[] buffer) {}
            @Override public void onEndOfSpeech() {}
            @Override public void onPartialResults(Bundle b) {}
            @Override public void onEvent(int type, Bundle b) {}
        });

        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE, pipe[0]);
        i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_CHANNEL_COUNT, 1);
        i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_ENCODING, AudioFormat.ENCODING_PCM_16BIT);
        i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_SAMPLING_RATE, rate);
        i.putExtra(RecognizerIntent.EXTRA_SEGMENTED_SESSION, RecognizerIntent.EXTRA_AUDIO_SOURCE);
        sr.startListening(i);
    }
}
