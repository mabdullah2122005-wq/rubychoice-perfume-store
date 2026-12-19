/**
 * Hidden "RUBY CHOICE" marks tiled over a product photo (the `.photo-mark`
 * tile in globals.css), for computer SCREENSHOTS and printing only. Shoppers
 * never see them while browsing: ContentGuard shows them for a moment when a
 * screenshot shortcut is pressed (class `photo-marks-on` on <html>), and
 * printing always has them. Saved photos get their marks from api/photo
 * instead. The photo files themselves stay clean (Google Shopping rejects
 * watermarked images).
 *
 * Put it inside the photo's positioned box, right AFTER the photo and before
 * badges/buttons, so those stay on top of it. It never takes clicks.
 */
export default function PhotoMark() {
  return <span aria-hidden="true" className="photo-mark" />;
}
