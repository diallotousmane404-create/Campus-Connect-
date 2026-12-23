package sn.uasz.campusconnect;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Affiche le site Campus Connect : les mises à jour du site arrivent sans réinstaller l'APK. */
public class MainActivity extends Activity {
    private static final String SITE = "https://campus-connect-uasz-hasb.onrender.com";
    private static final int CHOIX_FICHIER = 1;

    private WebView vue;
    private ValueCallback<Uri[]> retourFichier;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        vue = new WebView(this);
        setContentView(vue);

        WebSettings reglages = vue.getSettings();
        reglages.setJavaScriptEnabled(true);
        reglages.setDomStorageEnabled(true);
        reglages.setAllowFileAccess(false);
        reglages.setUserAgentString(reglages.getUserAgentString() + " CampusConnectApp");

        vue.setWebViewClient(new WebViewClient() {
            // Les PDF et les téléchargements s'ouvrent dans le navigateur du téléphone.
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest demande) {
                Uri url = demande.getUrl();
                if (Uri.parse(SITE).getHost().equals(url.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, url));
                } catch (ActivityNotFoundException e) {
                    // Aucune application pour ce lien.
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest demande, WebResourceError erreur) {
                if (!demande.isForMainFrame()) return;
                String page = "<meta name='viewport' content='width=device-width'>"
                        + "<body style='font-family:sans-serif;text-align:center;padding:3em 1em'>"
                        + "<h2>Pas de connexion</h2><p><a href='" + SITE + "'>Réessayer</a></p>";
                v.loadDataWithBaseURL(null, page, "text/html", "UTF-8", null);
            }
        });

        vue.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> retour, FileChooserParams params) {
                if (retourFichier != null) retourFichier.onReceiveValue(null);
                retourFichier = retour;
                Intent choix = new Intent(Intent.ACTION_GET_CONTENT)
                        .addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("*/*");
                try {
                    startActivityForResult(choix, CHOIX_FICHIER);
                } catch (ActivityNotFoundException e) {
                    retourFichier = null;
                    return false;
                }
                return true;
            }
        });

        if (etat == null || vue.restoreState(etat) == null) vue.loadUrl(SITE);
    }

    @Override
    protected void onActivityResult(int code, int resultat, Intent donnees) {
        if (code != CHOIX_FICHIER || retourFichier == null) return;
        retourFichier.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultat, donnees));
        retourFichier = null;
    }

    @Override
    protected void onSaveInstanceState(Bundle etat) {
        super.onSaveInstanceState(etat);
        vue.saveState(etat);
    }

    @Override
    public void onBackPressed() {
        if (vue.canGoBack()) vue.goBack();
        else super.onBackPressed();
    }
}
