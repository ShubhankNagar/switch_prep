package com.switchprep.config;

import java.io.IOException;
import java.time.Duration;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * Serves the Angular build when it is packaged in the jar (scripts/build-all.sh). Study pages are folders with an index.html;
 * any other address gets the empty app, which draws the page or its own "not found".
 */
@Configuration
public class SiteConfig implements WebMvcConfigurer {

    private static final String SITE = "classpath:/static/";

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // their names change with their content
        registry.addResourceHandler("/chunk-*.js", "/main-*.js", "/polyfills-*.js", "/styles-*.css")
                .addResourceLocations(SITE)
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
        registry.addResourceHandler("/**")
                .addResourceLocations(SITE)
                .setCacheControl(CacheControl.noCache())
                .resourceChain(false)
                .addResolver(new PageResolver());
    }

    private static final class PageResolver extends PathResourceResolver {

        @Override
        protected Resource getResource(String path, Resource location) throws IOException {
            boolean file = path.substring(path.lastIndexOf('/') + 1).contains(".");
            if (file) return super.getResource(path, location);
            if (path.startsWith("api/") || path.startsWith("actuator/")) return null;
            String folder = path.isEmpty() || path.endsWith("/") ? path : path + "/";
            Resource page = super.getResource(folder + "index.html", location);
            return page != null ? page : super.getResource("index.csr.html", location);
        }
    }
}
