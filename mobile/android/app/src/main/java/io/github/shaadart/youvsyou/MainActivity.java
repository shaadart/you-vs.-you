package io.github.shaadart.youvsyou;

import android.os.Bundle;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(TranscribePlugin.class);  // voice notes: the phone's own speech recognizer
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // If the page's process dies, Android would close the whole app. Start the screen again
        // instead: the person lands back in the app, and their saved work is still on the device.
        if (bridge != null) bridge.addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                runOnUiThread(MainActivity.this::recreate);
                return true;
            }
        });
    }
}
