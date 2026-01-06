// footer.js
const footer = document.createElement("footer");
footer.className = "footer";

footer.innerHTML = `
  <div class="footer-content">
    <nav class="footer-links">
      <a href="about.html">Über mich</a>
      <a href="privacy.html">Datenschutz</a>
      <a href="imprint.html">Impressum</a>
    </nav>

    <div class="footer-copy">
      © ${new Date().getFullYear()} Dein Name
    </div>
  </div>
`;

document.body.appendChild(footer);
