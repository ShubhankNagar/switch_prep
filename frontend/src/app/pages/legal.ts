import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ISSUES_URL } from '../core/api.config';

@Component({
  selector: 'app-privacy',
  imports: [RouterLink],
  template: `
    <article class="card article legal">
      <h1>Privacy</h1>
      <p class="muted">Last changed on 24 December 2026</p>
      <p>SwitchPrep is a free interview-preparation site. You can use all of it without an account; your progress is then kept only in your own
        browser.</p>
      <h2>If you sign in with Google</h2>
      <p>Signing in is optional. It keeps your progress on our server so you can use it on more than one device. When you sign in, we store:</p>
      <ul>
        <li>your name and email address, as provided by Google, and Google's identifier for your account;</li>
        <li>what you track on the site: items marked done or for revision, your notes, quiz scores, your daily routine and the start date of your plan.</li>
      </ul>
      <p>We never see your Google password, and we do not ask Google for anything beyond your basic profile.</p>
      <h2>What we do with it</h2>
      <p>It is used only to show your own progress back to you. It is not sold, shared or used for advertising, and the site has no analytics or
        tracking.</p>
      <h2>What is kept in your browser</h2>
      <p>Your progress, your theme, the last pages you studied, unfinished lab code and, if you signed in, the key that keeps you signed in. The site
        also saves the pages you open so that they work offline. Clearing the site's data in your browser removes all of it.</p>
      <h2>Other companies involved</h2>
      <ul>
        <li>The site is hosted on GitHub Pages. The sync server runs on Render and its database on TiDB Cloud. Like any host, they see the IP
          address of each request.</li>
        <li>The sign-in button comes from Google and loads only on the account page.</li>
        <li>Python labs run in your own browser and your code is never sent to us. The first time you run a lab, your browser downloads Python
          (Pyodide) from the public jsDelivr network.</li>
      </ul>
      <h2>Deleting it</h2>
      <p>Open <a routerLink="/account">Account and data</a> and choose <b>Delete my account</b>. This removes your account and everything stored for
        it from the server straight away. <b>Export progress</b> on the same page gives you a copy first.</p>
      <h2>Questions</h2>
      <p>Raise an issue on the project's <a [href]="issues" target="_blank" rel="noopener">GitHub repository</a>. Issues are public, so leave
        personal details out.</p>
    </article>
  `,
})
export class PrivacyPage {
  protected issues = ISSUES_URL;
}

@Component({
  selector: 'app-terms',
  imports: [RouterLink],
  template: `
    <article class="card article legal">
      <h1>Terms of use</h1>
      <p class="muted">Last changed on 24 December 2026</p>
      <p>SwitchPrep is a free study site run by individuals. By using it you agree to the following.</p>
      <h2>The study material</h2>
      <p>The notes, answers and plans are written to help you prepare. They can contain mistakes and go out of date, and they do not promise an
        interview, an offer or a salary. Check anything important against the official documentation.</p>
      <p>You may use the material for your own preparation. Please link to it instead of republishing it.</p>
      <p>Company names show where a question was reported to have been asked. SwitchPrep is not connected to or endorsed by those companies.</p>
      <h2>Your account</h2>
      <p>An account is optional and personal. Do not try to disrupt the service, get into other people's accounts, or store anything unlawful in
        your notes. Accounts used that way can be removed.</p>
      <h2>Availability</h2>
      <p>The service is provided as it is, without a guarantee that it is always available or that saved data can never be lost. Use
        <a routerLink="/account">Export progress</a> to keep your own copy. How your data is handled is described in <a routerLink="/privacy">Privacy</a>.</p>
      <h2>Changes and questions</h2>
      <p>These terms can change; the date at the top shows when they last did. Questions are welcome on the project's
        <a [href]="issues" target="_blank" rel="noopener">GitHub repository</a>.</p>
    </article>
  `,
})
export class TermsPage {
  protected issues = ISSUES_URL;
}
