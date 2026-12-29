package ng.saurara.prototype;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(SherpaTranscribePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Back goes to the page before. On the first page it leaves the app running, so transcribing is not cut off.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView page = getBridge() == null ? null : getBridge().getWebView();
                if (page != null && page.canGoBack()) page.goBack();
                else moveTaskToBack(true);
            }
        });
    }
}
