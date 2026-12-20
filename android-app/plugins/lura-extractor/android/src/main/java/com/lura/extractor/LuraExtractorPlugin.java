package com.lura.extractor;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.schabi.newpipe.extractor.MediaFormat;
import org.schabi.newpipe.extractor.NewPipe;
import org.schabi.newpipe.extractor.ServiceList;
import org.schabi.newpipe.extractor.stream.AudioStream;
import org.schabi.newpipe.extractor.stream.DeliveryMethod;
import org.schabi.newpipe.extractor.stream.StreamInfo;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "LuraExtractor")
public class LuraExtractorPlugin extends Plugin {
    private static final ExecutorService POOL = Executors.newFixedThreadPool(3);
    private static final ConcurrentHashMap<String, Object[]> CACHE = new ConcurrentHashMap<>();
    private static final long TTL_MS = 3L * 60 * 60 * 1000;
    private static final Object LOCK = new Object();
    private static boolean ready = false;

    @PluginMethod
    public void ping(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ok", true);
        call.resolve(r);
    }

    @PluginMethod
    public void resolve(final PluginCall call) {
        final String id = call.getString("id");
        if (id == null || !id.matches("[A-Za-z0-9_-]{6,20}")) {
            call.reject("id tidak valid");
            return;
        }
        POOL.execute(() -> {
            try {
                call.resolve(find(id, call.getString("ua")));
            } catch (Throwable e) {
                String m = e.getMessage();
                call.reject(m == null ? e.getClass().getSimpleName() : m);
            }
        });
    }

    private static int score(AudioStream a) {
        int s = a.getAverageBitrate();
        if (a.getFormat() == MediaFormat.WEBMA_OPUS) s += 10000;
        return s;
    }

    private static String probe(String url, String ua) {
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(8000);
            c.setReadTimeout(8000);
            c.setRequestProperty("User-Agent", ua);
            c.setRequestProperty("Referer", "https://lura-sigma.vercel.app/");
            c.setRequestProperty("Range", "bytes=0-1023");
            int code = c.getResponseCode();
            if (code == 200 || code == 206) {
                InputStream in = c.getInputStream();
                byte[] b = new byte[512];
                int n = in.read(b);
                in.close();
                c.disconnect();
                return n > 0 ? "ok" : "kosong";
            }
            c.disconnect();
            return "HTTP " + code;
        } catch (Exception e) {
            return e.getClass().getSimpleName();
        }
    }

    private JSObject find(String id, String ua) throws Exception {
        long now = System.currentTimeMillis();
        Object[] c = CACHE.get(id);
        if (c != null && now - (Long) c[0] < TTL_MS) return (JSObject) c[1];
        synchronized (LOCK) {
            if (!ready) {
                NewPipe.init(new HttpDownloader());
                ready = true;
            }
        }
        StreamInfo info = StreamInfo.getInfo(ServiceList.YouTube, "https://www.youtube.com/watch?v=" + id);
        List<AudioStream> cands = new ArrayList<>();
        for (AudioStream a : info.getAudioStreams()) {
            if (a.getDeliveryMethod() != DeliveryMethod.PROGRESSIVE_HTTP) continue;
            if (!a.isUrl()) continue;
            cands.add(a);
        }
        if (cands.isEmpty()) throw new Exception("tidak ada aliran audio langsung");
        Collections.sort(cands, (x, y) -> score(y) - score(x));
        String agent = (ua == null || ua.isEmpty())
                ? "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36"
                : ua;
        StringBuilder why = new StringBuilder();
        int tried = 0;
        for (AudioStream a : cands) {
            if (tried++ >= 4) break;
            String p = probe(a.getContent(), agent);
            if ("ok".equals(p)) {
                JSObject r = new JSObject();
                r.put("url", a.getContent());
                r.put("format", a.getFormat() == null ? "" : a.getFormat().name());
                r.put("bitrate", a.getAverageBitrate());
                if (CACHE.size() > 200) CACHE.clear();
                CACHE.put(id, new Object[] { now, r });
                return r;
            }
            if (why.length() > 0) why.append(", ");
            why.append(a.getFormat() == null ? "?" : a.getFormat().name()).append(' ').append(p);
        }
        throw new Exception("semua aliran ditolak: " + why);
    }
}
