/**
 */
package org.example.exampleProject;

import org.eclipse.emf.common.util.EList;

/**
 * <!-- begin-user-doc -->
 * A representation of the model object '<em><b>Function Call</b></em>'.
 * <!-- end-user-doc -->
 *
 * <p>
 * The following features are supported:
 * </p>
 * <ul>
 *   <li>{@link org.example.exampleProject.FunctionCall#getExpression <em>Expression</em>}</li>
 *   <li>{@link org.example.exampleProject.FunctionCall#getFunctionDef <em>Function Def</em>}</li>
 * </ul>
 *
 * @see org.example.exampleProject.ExampleProjectPackage#getFunctionCall()
 * @model
 * @generated
 */
public interface FunctionCall extends Statement, Expression {
	/**
	 * Returns the value of the '<em><b>Expression</b></em>' containment reference list.
	 * The list contents are of type {@link org.example.exampleProject.Expression}.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Expression</em>' containment reference list.
	 * @see org.example.exampleProject.ExampleProjectPackage#getFunctionCall_Expression()
	 * @model containment="true"
	 * @generated
	 */
	EList<Expression> getExpression();

	/**
	 * Returns the value of the '<em><b>Function Def</b></em>' reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @return the value of the '<em>Function Def</em>' reference.
	 * @see #setFunctionDef(FunctionDef)
	 * @see org.example.exampleProject.ExampleProjectPackage#getFunctionCall_FunctionDef()
	 * @model required="true"
	 * @generated
	 */
	FunctionDef getFunctionDef();

	/**
	 * Sets the value of the '{@link org.example.exampleProject.FunctionCall#getFunctionDef <em>Function Def</em>}' reference.
	 * <!-- begin-user-doc -->
	 * <!-- end-user-doc -->
	 * @param value the new value of the '<em>Function Def</em>' reference.
	 * @see #getFunctionDef()
	 * @generated
	 */
	void setFunctionDef(FunctionDef value);

} // FunctionCall
