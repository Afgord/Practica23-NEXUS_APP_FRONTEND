
import AuthService from './AuthService.js';

// URL base de nuestra API REST.
const BASE_URL = 'http://localhost:8080/api';

/**
 * Servicio encargado de la comunicación con la API REST
 * para la consulta y creación de comentarios.
 *
 * Utiliza el token JWT del usuario autenticado para
 * realizar las peticiones HTTP al backend.
 */
class CommentService {

    /**
     * Genera las cabeceras HTTP necesarias para realizar
     * peticiones a la API protegida mediante JWT.
     *
     * @returns {Object} Cabeceras de la petición HTTP.
     */
    static getHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${AuthService.getToken()}`
        };
    }

    /**
     * Procesa la respuesta recibida desde la API.
     * En caso de error, genera una excepción con el
     * mensaje correspondiente.
     *
     * @param {Response} res Respuesta HTTP de la API.
     * @param {string} defaultMessage Mensaje de error por defecto.
     * @returns {Promise<Object>} Datos recibidos desde la API.
     * @throws {Error} Si la petición HTTP no fue exitosa.
     */
    static async handleResponse(res, defaultMessage) {
        const data = await res.json();

        if (!res.ok) {

            // Si la sesión ya no es válida, eliminamos
            // los datos de autenticación almacenados.
            if (res.status === 401) {
                AuthService.logout();
                throw new Error('Tu sesión expiró, vuelve a iniciar sesión');
            }

            // Utilizamos el mensaje de la API o, en su
            // defecto, nuestro mensaje de error.
            throw new Error(data.error || defaultMessage);
        }

        return data;
    }

    /**
     * Obtiene los comentarios asociados a una publicación
     * mediante una petición HTTP GET.
     *
     * @param {number} postId Identificador de la publicación.
     * @returns {Promise<Array>} Comentarios de la publicación.
     */
    static async getByPost(postId) {
        const response = await fetch(`${BASE_URL}/comments/post/${postId}`, {
            headers: this.getHeaders()
        });

        return this.handleResponse(
            response,
            'Error al obtener los comentarios'
        );
    }

    /**
     * Registra un nuevo comentario asociado a una publicación
     * mediante una petición HTTP POST.
     *
     * No se envía el identificador del usuario, ya que
     * el backend identifica al autor mediante su token JWT.
     *
     * @param {number} postId Identificador de la publicación.
     * @param {string} text Contenido del comentario.
     * @returns {Promise<Object>} Comentario registrado.
     */
    static async create(postId, text) {
        const response = await fetch(`${BASE_URL}/comments`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify({ postId, text })
        });

        return this.handleResponse(
            response,
            'Error al crear el comentario'
        );
    }
}

export default CommentService;
