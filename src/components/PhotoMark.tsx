/**
 * Hidden "RUBY CHOICE" marks tiled over a product photo (the `.photo-mark`
 * tile in globals.css). Shoppers normally never see them: ContentGuard
 * switches them on (class `photo-marks-on` on <html>, kept for the rest of
 * the visit) when someone tries to save a photo or presses a screenshot
 * shortcut, so whatever they capture next carries the marks. Printing always
 * shows them. The photo files themselves stay clean (Google Shopping rejects
 * watermarked images).
 *
 * Put it inside the photo's positioned box, right AFTER the photo and before
 * badges/buttons, so those stay on top of it. It never takes clicks.
 */
export default function PhotoMark() {
  return <span aria-hidden="true" className="photo-mark" />;
}
