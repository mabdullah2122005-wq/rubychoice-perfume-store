/**
 * Many small, faint "RUBY CHOICE" marks laid over a product photo (the
 * `.photo-mark` tile in globals.css). A website can't block or detect
 * screenshots, so the marks sit on the photo all the time and every
 * screenshot carries them; the photo files themselves stay clean (Google
 * Shopping rejects watermarked images).
 *
 * Put it inside the photo's positioned box, right AFTER the photo and before
 * badges/buttons, so those stay on top of it. It never takes clicks.
 */
export default function PhotoMark() {
  return <span aria-hidden="true" className="photo-mark" />;
}
