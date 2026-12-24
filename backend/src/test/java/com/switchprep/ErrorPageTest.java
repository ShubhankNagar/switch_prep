package com.switchprep;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

/** A real server, because MockMvc does not forward to the error page. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.datasource.url=jdbc:h2:mem:switchprep-error;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@ActiveProfiles({"dev", "test"})
@Import(FakeGoogleConfig.class)
class ErrorPageTest {

    @Autowired
    TestRestTemplate http;

    @Test
    void browsersGetOurPageAndTheAppGetsJson() {
        ResponseEntity<String> page = ask(MediaType.TEXT_HTML);
        assertThat(page.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(page.getBody()).contains("Page not found | SwitchPrep").doesNotContain("Whitelabel");
        assertThat(ask(MediaType.APPLICATION_JSON).getBody()).startsWith("{").contains("404");
    }

    private ResponseEntity<String> ask(MediaType type) {
        HttpHeaders headers = new HttpHeaders();
        headers.setAccept(java.util.List.of(type));
        return http.exchange("/gone.json", HttpMethod.GET, new HttpEntity<>(headers), String.class);
    }
}
