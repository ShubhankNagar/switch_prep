package com.switchprep;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** The website inside the jar, with the small stand-in for the Angular build in src/test/resources/static. */
@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:switchprep-site;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@ActiveProfiles({"dev", "test"})
@Import(FakeGoogleConfig.class)
class SiteTest {

    @Autowired
    MockMvc mvc;

    @ParameterizedTest
    @CsvSource({"/dsa/arrays/, arrays", "/dsa/arrays, arrays", "/dashboard/, shell", "/plan/3/, shell", "/no/such/page, shell"})
    void pagesAreFoldersAndEverythingElseIsTheApp(String path, String title) throws Exception {
        mvc.perform(get(path)).andExpect(status().isOk()).andExpect(content().string(containsString("<title>" + title)))
                .andExpect(header().string("Cache-Control", "no-cache"));
    }

    @Test
    void hashedFilesAreCachedForGood() throws Exception {
        mvc.perform(get("/chunk-TEST.js")).andExpect(status().isOk()).andExpect(header().string("Cache-Control", containsString("immutable")));
    }

    @Test
    void missingFilesAndUnknownApiAddressesAreNotPages() throws Exception {
        mvc.perform(get("/chunk-GONE.js")).andExpect(status().isNotFound());
        mvc.perform(get("/content/none.json")).andExpect(status().isNotFound());
        mvc.perform(get("/api/none")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/none")).andExpect(status().isNotFound());
    }
}
