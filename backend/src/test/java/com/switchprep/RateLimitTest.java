package com.switchprep;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.switchprep.common.RateLimitFilter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Requests per minute, with the caps set low enough to hit. */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:switchprep-rate;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
        "app.limits.requests-per-minute=3",
        "app.limits.sign-ins-per-minute=2",
        "app.cors.allowed-origins=https://site.example",
})
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
@Import(FakeGoogleConfig.class)
class RateLimitTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Autowired
    RateLimitFilter filter;

    /** A test must not start with counts from another, nor cross into a new minute half way. */
    @BeforeEach
    void startFreshMinute() throws InterruptedException {
        long left = 60_000 - System.currentTimeMillis() % 60_000;
        if (left < 5_000) Thread.sleep(left + 10);
        Object window = ReflectionTestUtils.getField(filter, "window");
        ((java.util.Map<?, ?>) ReflectionTestUtils.getField(window, "counts")).clear();
    }

    private MockHttpServletRequestBuilder signIn(String sub, String address) {
        return post("/api/auth/google").header("X-Forwarded-For", address + ", 10.0.0.1").header("Origin", "https://site.example")
                .contentType(MediaType.APPLICATION_JSON).content("{\"credential\":\"google:" + sub + ":" + sub + "@example.com:User\"}");
    }

    private String token(String sub, String address) throws Exception {
        return "Bearer " + json.readTree(mvc.perform(signIn(sub, address)).andReturn().getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void signInsAreCappedPerAddress() throws Exception {
        mvc.perform(signIn("a", "1.1.1.1")).andExpect(status().isOk());
        mvc.perform(signIn("a", "1.1.1.1")).andExpect(status().isOk());
        // the site can read the refusal: it carries the CORS header
        mvc.perform(signIn("a", "1.1.1.1")).andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "60"))
                .andExpect(header().string("Access-Control-Allow-Origin", "https://site.example"))
                .andExpect(jsonPath("$.error").exists());
        mvc.perform(signIn("a", "2.2.2.2")).andExpect(status().isOk());
    }

    @Test
    void requestsAreCappedPerAccount() throws Exception {
        String one = token("one", "3.3.3.3");
        String two = token("two", "3.3.3.3");
        for (int i = 0; i < 3; i++) mvc.perform(get("/api/progress").header("Authorization", one)).andExpect(status().isOk());
        mvc.perform(get("/api/progress").header("Authorization", one)).andExpect(status().isTooManyRequests());
        mvc.perform(get("/api/progress").header("Authorization", two)).andExpect(status().isOk());
    }

    @Test
    void healthAndPreflightAreNotCounted() throws Exception {
        for (int i = 0; i < 6; i++) {
            mvc.perform(get("/actuator/health/liveness")).andExpect(status().isOk());
            mvc.perform(options("/api/progress").header("Origin", "https://site.example").header("Access-Control-Request-Method", "GET"))
                    .andExpect(status().isOk());
        }
    }
}
