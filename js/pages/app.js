import AuthService from "../services/AuthService.js";
import PostService from "../services/PostService.js";
import CommentService from "../services/CommentService.js";
import {
  composerTemplate,
  postCardTemplate,
  postModalTemplate,
  commentsSectionTemplate,
  commentTemplate,
} from "../templates.js";

/**
 * ============================================================
 *  app.js — Controlador de index.html (el feed)
 * ============================================================
 */

// Referencias a elementos del DOM
const composer = document.getElementById("composer-user-info");
const postsContainer = document.getElementById("posts-container");
const modalRoot = document.getElementById("modal-root");
const logoutBtn = document.getElementById("logout-btn");

/**
 * Punto de entrada de la página.
 */
document.addEventListener("DOMContentLoaded", () => {
  // TODO: 1. Si NO hay sesión (AuthService.isAuthenticated()),
  // redirigir a 'login.html' y hacer return
  if (!AuthService.isAuthenticated()) {
    window.location.href = "login.html";
    return;
  }

  // TODO: 2. Llamar a renderUser()
  renderUser();

  // TODO: 3. Llamar a setupEventListeners()
  setupEventListeners();

  // TODO: 4. Llamar a loadPosts()
  loadPosts();
});

/**
 * Pinta el avatar y el "¿Qué estás pensando?" con el usuario del login.
 */
function renderUser() {
  // TODO: 1. Obtener el usuario con AuthService.getUser()
  const user = AuthService.getUser();

  // TODO: 2. Inyectar composerTemplate(user) en composer.innerHTML
  composer.innerHTML = composerTemplate(user);
}

/**
 * Registra los eventos de la página.
 */
function setupEventListeners() {
  // TODO: 1. Escuchar 'click' en logoutBtn:
  //          - AuthService.logout()
  //          - Redirigir a 'login.html'
  logoutBtn.addEventListener('click', () => {
    AuthService.logout();
    window.location.href = 'login.html';
  })

  // TODO: 2. Escuchar 'click' en composer (delegación de eventos: el trigger se creó con innerHTML):
  //          - Si e.target.closest('#open-post-modal') existe, llamar a openModal()
  composer.addEventListener('click', (e) => {
    openModal();
  })

  // TODO: 3. Escuchar 'click' en modalRoot (el modal tampoco existe al cargar la página):
  //          - Si se hizo clic en la X (e.target.closest('.close-modal'))
  //            o fuera del modal (e.target.classList.contains('modal-overlay')), llamar a closeModal()
  //
  modalRoot.addEventListener('click', (e) => {
  if (
    e.target.closest('.close-modal') ||
    e.target.classList.contains('modal-overlay')
  ) {
    closeModal();
  }
});
  // TODO: 4. Escuchar 'submit' en modalRoot y pasarle la función createPost
  modalRoot.addEventListener('submit', createPost);

  // Delegación de eventos para los botones Comentar
  // generados dinámicamente en las tarjetas del feed.
  postsContainer.addEventListener('click', (e) => {
  const commentBtn = e.target.closest('.comment-btn');

  if (commentBtn) {
    toggleComments(commentBtn);
  }
});

// Delegación de eventos para los formularios de comentarios
// generados dinámicamente en las publicaciones.
postsContainer.addEventListener('submit', createComment);
}

/**
 * Pide los posts a la API y pinta una tarjeta por cada uno.
 */
async function loadPosts() {
  // TODO: 1. Dentro de un try, obtener los posts con await PostService.getAll()
  try {
    const posts = await PostService.getAll();
    postsContainer.innerHTML = "";
    if (posts.length === 0) {
      postsContainer.innerHTML = "<p>No hay posts aun</p>";
      return;
    }

    posts.forEach((post) => {
      const card = document.createElement("div");
      card.className = "post-card fade-in";
      card.innerHTML = postCardTemplate(post);
      postsContainer.appendChild(card);
    });
  } catch (error) {
    handleError(error);
  }
  // TODO: 2. Limpiar postsContainer.innerHTML (quita el "Cargando posts...")
  // TODO: 3. Si no hay posts, poner '<p style="text-align: center;">No hay posts aún</p>' y hacer return
  // TODO: 4. Recorrer los posts. Para cada uno:
  //          - Crear un div con document.createElement('div')
  //          - Asignarle className = 'post-card fade-in'
  //          - Inyectarle postCardTemplate(post) en innerHTML
  //          - Agregarlo a postsContainer con appendChild
  // TODO: 5. En el catch, llamar a handleError(error)
}

/**
 * Abre el modal de crear publicación.
 */
function openModal() {
  // TODO: Inyectar postModalTemplate() en modalRoot.innerHTML
  modalRoot.innerHTML = postModalTemplate();
}

/**
 * Cierra el modal.
 */
function closeModal() {
  // TODO: Vaciar modalRoot.innerHTML
  modalRoot.innerHTML = '';
}

/**
 * Envía el formulario del modal y recarga el feed.
 *
 * @param {SubmitEvent} e - El evento submit
 */
async function createPost(e) {
  // TODO: 1. Si e.target.id no es 'create-post-form', hacer return
  if (e.target.id !== 'create-post-form') {
    return;
  }

  // TODO: 2. Llamar a e.preventDefault()
  e.preventDefault();

  // TODO: 3. Leer los valores de #post-title y #post-content (con .trim())
  const title = document.getElementById('post-title').value.trim();
  const content = document.getElementById('post-content').value.trim();

  // TODO: 4. Dentro de un try:
  //          - await PostService.create(title, content)
  //          - closeModal()
  //          - loadPosts() para ver el post nuevo
  try {
    await PostService.create(title, content);
    closeModal();
    await loadPosts();
  } catch (error) {
  // TODO: 5. En el catch, llamar a handleError(error)
  handleError(error);
  }
}

/**
 * Abre o cierra la sección de comentarios de una publicación.
 *
 * @param {HTMLElement} button Botón Comentar seleccionado.
 */
async function toggleComments(button) {
  const postId = Number(button.dataset.postId);
  const card = button.closest('.post-card');

  const commentsSection = card.querySelector('.comments-section');

  // Si la sección ya existe, la cerramos.
  if (commentsSection) {
    commentsSection.remove();
    return;
  }

  // Generamos la sección de comentarios para el usuario actual.
  const currentUser = AuthService.getUser();

  card.insertAdjacentHTML(
    'beforeend',
    commentsSectionTemplate({ id: postId }, currentUser)
  );

  // Consultamos los comentarios de la publicación.
  try {
    await loadComments(postId);
  } catch (error) {
    handleError(error);
  }
}

/**
 * Consulta los comentarios de una publicación y
 * los muestra dentro de su sección correspondiente.
 *
 * @param {number} postId Identificador de la publicación.
 */
async function loadComments(postId) {
  const comments = await CommentService.getByPost(postId);

  const commentsList = document.getElementById(`comments-${postId}`);

  // Verificamos que la sección continúe abierta.
  if (!commentsList) {
    return;
  }

  // Generamos el HTML de cada comentario.
  commentsList.innerHTML = comments
    .map(comment => commentTemplate(comment))
    .join('');
}

/**
 * Registra un comentario en la publicación seleccionada
 * y actualiza su sección de comentarios.
 *
 * @param {Event} e Evento submit del formulario.
 */
async function createComment(e) {

  // Verificamos que el evento corresponda
  // a un formulario de comentarios.
  if (!e.target.matches('.comment-form')) {
    return;
  }

  // Evitamos que el navegador recargue la página.
  e.preventDefault();

  const form = e.target;

  // Obtenemos el identificador de la publicación.
  const postId = Number(form.dataset.postId);

  // Recuperamos el contenido del comentario.
  const input = form.querySelector('.comment-input');
  const text = input.value.trim();

  // Evitamos enviar comentarios vacíos.
  if (!text) {
    return;
  }

  try {
    // Registramos el comentario mediante la API REST.
    await CommentService.create(postId, text);

    // Limpiamos el campo de texto.
    form.reset();

    // Actualizamos los comentarios de esta publicación.
    await loadComments(postId);

  } catch (error) {
    handleError(error);
  }
}

/**
 * Muestra el error; si la sesión se cerró (401) regresa al login.
 *
 * @param {Error} error
 */
function handleError(error) {
  alert(error.message);
  if (!AuthService.isAuthenticated()) {
    window.location.href = "login.html";
  }
}
