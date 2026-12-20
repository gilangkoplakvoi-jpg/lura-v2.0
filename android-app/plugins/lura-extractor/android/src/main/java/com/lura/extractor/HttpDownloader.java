package com.lura.extractor;

import org.schabi.newpipe.extractor.downloader.Downloader;
import org.schabi.newpipe.extractor.downloader.Request;
import org.schabi.newpipe.extractor.downloader.Response;
import org.schabi.newpipe.extractor.exceptions.ReCaptchaException;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.GZIPInputStream;

public class HttpDownloader extends Downloader {
    private static final String UA = "Mozilla/5.0 (Windows NT 10.0; rv:128.0) Gecko/20100101 Firefox/128.0";

    @Override
    public Response execute(Request request) throws IOException, ReCaptchaException {
        HttpURLConnection c = (HttpURLConnection) new URL(request.url()).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(25000);
        c.setRequestMethod(request.httpMethod());
        c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", UA);
        for (Map.Entry<String, List<String>> e : request.headers().entrySet()) {
            String k = e.getKey();
            List<String> vs = e.getValue();
            if (k == null || vs == null || vs.isEmpty() || k.equalsIgnoreCase("Accept-Encoding")) continue;
            c.setRequestProperty(k, String.join(", ", vs));
        }
        byte[] body = request.dataToSend();
        if (body != null && body.length > 0) {
            c.setDoOutput(true);
            c.setFixedLengthStreamingMode(body.length);
            try (OutputStream o = c.getOutputStream()) {
                o.write(body);
            }
        }
        int code = c.getResponseCode();
        String msg = c.getResponseMessage();
        if (code == 429) {
            c.disconnect();
            throw new ReCaptchaException("Dibatasi (429)", request.url());
        }
        InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
        String text = "";
        if (in != null) {
            if ("gzip".equalsIgnoreCase(c.getContentEncoding())) in = new GZIPInputStream(in);
            ByteArrayOutputStream bo = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
            in.close();
            text = new String(bo.toByteArray(), StandardCharsets.UTF_8);
        }
        Map<String, List<String>> hs = new HashMap<>();
        for (Map.Entry<String, List<String>> e : c.getHeaderFields().entrySet()) {
            if (e.getKey() != null) hs.put(e.getKey(), e.getValue());
        }
        String last = c.getURL().toString();
        c.disconnect();
        return new Response(code, msg, hs, text, last);
    }
}
