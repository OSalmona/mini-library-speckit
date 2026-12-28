// Books for development only. The titles are real; the ISBNs are made up.

type Sample = {
  title: string;
  authors: string[];
  categories: string[];
  copies: number;
  publicationYear?: number;
};

const books: Sample[] = [
  { title: "ألف ليلة وليلة", authors: ["مؤلف مجهول"], categories: ["قصص", "تراث"], copies: 3 },
  { title: "كليلة ودمنة", authors: ["عبد الله بن المقفع"], categories: ["قصص", "تراث"], copies: 2 },
  { title: "البخلاء", authors: ["الجاحظ"], categories: ["تراث"], copies: 1 },
  { title: "مقدمة ابن خلدون", authors: ["ابن خلدون"], categories: ["تاريخ", "تراث"], copies: 2, publicationYear: 1377 },
  { title: "رحلة ابن بطوطة", authors: ["ابن بطوطة"], categories: ["تاريخ", "رحلات"], copies: 1 },
  { title: "الأيام", authors: ["طه حسين"], categories: ["سيرة"], copies: 3, publicationYear: 1929 },
  { title: "عودة الروح", authors: ["توفيق الحكيم"], categories: ["روايات"], copies: 2, publicationYear: 1933 },
  { title: "زقاق المدق", authors: ["نجيب محفوظ"], categories: ["روايات"], copies: 2, publicationYear: 1947 },
  { title: "بين القصرين", authors: ["نجيب محفوظ"], categories: ["روايات"], copies: 4, publicationYear: 1956 },
  { title: "النبي", authors: ["جبران خليل جبران"], categories: ["أدب"], copies: 1, publicationYear: 1923 },
  { title: "Pride and Prejudice", authors: ["Jane Austen"], categories: ["Novels"], copies: 3, publicationYear: 1813 },
  { title: "Frankenstein", authors: ["Mary Shelley"], categories: ["Novels", "Science fiction"], copies: 2, publicationYear: 1818 },
  { title: "Jane Eyre", authors: ["Charlotte Brontë"], categories: ["Novels"], copies: 1, publicationYear: 1847 },
  { title: "Moby-Dick", authors: ["Herman Melville"], categories: ["Novels", "Adventure"], copies: 1, publicationYear: 1851 },
  { title: "Great Expectations", authors: ["Charles Dickens"], categories: ["Novels"], copies: 2, publicationYear: 1861 },
  { title: "Alice's Adventures in Wonderland", authors: ["Lewis Carroll"], categories: ["Children"], copies: 5, publicationYear: 1865 },
  { title: "Treasure Island", authors: ["Robert Louis Stevenson"], categories: ["Adventure", "Children"], copies: 2, publicationYear: 1883 },
  { title: "The Time Machine", authors: ["H. G. Wells"], categories: ["Science fiction"], copies: 1, publicationYear: 1895 },
  { title: "Dracula", authors: ["Bram Stoker"], categories: ["Novels"], copies: 0, publicationYear: 1897 },
  { title: "The Communist Manifesto", authors: ["Karl Marx", "Friedrich Engels"], categories: ["History"], copies: 1, publicationYear: 1848 },
];

/** A valid ISBN-13 from a number: 978-0-00-001nnn and its check digit. */
function madeUpIsbn(number: number): string {
  const digits = `978000001${String(number).padStart(3, "0")}`;
  const sum = [...digits].reduce((total, d, i) => total + Number(d) * (i % 2 ? 3 : 1), 0);
  return digits + ((10 - (sum % 10)) % 10);
}

export const sampleBooks = books.map((book, index) => ({ ...book, isbn: madeUpIsbn(index + 1) }));
