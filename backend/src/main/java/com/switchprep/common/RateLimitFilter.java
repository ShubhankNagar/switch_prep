package com.switchprep.common;

import com.switchprep.config.AppProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Caps requests per minute: signed-in requests per account, everything else per address. Counts are kept in memory, which is
 * enough for one small server. Runs after {@link com.switchprep.auth.JwtAuthFilter}, see SecurityConfig.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    /** An address is easy to fake, so all sign-ins together have a cap as well: this many times the cap of one address. */
    private static final int ALL_ADDRESSES = 20;
    /** Bounds memory when requests claim to come from ever new addresses. */
    private static final int MAX_CALLERS = 10_000;

    private final AppProperties.Limits limits;
    private volatile Window window = new Window(0, new ConcurrentHashMap<>());

    public RateLimitFilter(AppProperties props) {
        this.limits = props.limits();
    }

    private record Window(long minute, Map<String, AtomicInteger> counts) {

        boolean allows(String caller, int max) {
            String key = counts.size() < MAX_CALLERS || counts.containsKey(caller) ? caller : "others";
            return counts.computeIfAbsent(key, k -> new AtomicInteger()).incrementAndGet() <= max;
        }
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/") || HttpMethod.OPTIONS.matches(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Window now = currentWindow();
        boolean allowed;
        if (request.getRequestURI().startsWith("/api/auth/")) {
            int max = limits.signInsPerMinute();
            allowed = now.allows("sign-in " + address(request), max) && now.allows("sign-in", max * ALL_ADDRESSES);
        } else {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            allowed = now.allows(auth != null ? "user " + auth.getPrincipal() : address(request), limits.requestsPerMinute());
        }
        if (allowed) {
            chain.doFilter(request, response);
            return;
        }
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader(HttpHeaders.RETRY_AFTER, "60");
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write("{\"error\":\"Too many requests. Try again in a minute.\"}");
    }

    private Window currentWindow() {
        long minute = System.currentTimeMillis() / 60_000;
        Window w = window;
        if (w.minute() == minute) return w;
        synchronized (this) {
            if (window.minute() != minute) window = new Window(minute, new ConcurrentHashMap<>());
            return window;
        }
    }

    /** Behind the host's proxy every request has the proxy's address; the visitor's is the first one in the header. */
    private static String address(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        return forwarded == null || forwarded.isBlank() ? request.getRemoteAddr() : forwarded.split(",", 2)[0].strip();
    }
}
