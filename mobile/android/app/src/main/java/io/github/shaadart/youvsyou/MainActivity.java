package io.github.shaadart.youvsyou;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(TranscribePlugin.class);  // voice notes: the phone's own speech recognizer
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
